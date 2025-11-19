import { BaseQueryFn } from '@reduxjs/toolkit/query';
import { createApi, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { PerformanceService } from './performanceService';
import CacheService from './cacheService';
import ErrorService from './errorService';

interface OptimizedApiOptions {
  enableCache?: boolean;
  cacheExpiry?: number;
  enablePerformanceMonitoring?: boolean;
  retryAttempts?: number;
  retryDelay?: number;
}

class OptimizedApiService {
  private static instance: OptimizedApiService;
  private cacheService: CacheService;
  private performanceService: PerformanceService;
  private errorService: ErrorService;

  static getInstance(): OptimizedApiService {
    if (!OptimizedApiService.instance) {
      OptimizedApiService.instance = new OptimizedApiService();
    }
    return OptimizedApiService.instance;
  }

  constructor() {
    this.cacheService = CacheService.getInstance();
    this.performanceService = PerformanceService.getInstance();
    this.errorService = ErrorService.getInstance();
  }

  // Create optimized base query with caching and performance monitoring
  createOptimizedBaseQuery(
    baseQuery: BaseQueryFn,
    options: OptimizedApiOptions = {}
  ): BaseQueryFn {
    const {
      enableCache = true,
      cacheExpiry = 5 * 60 * 1000, // 5 minutes
      enablePerformanceMonitoring = true,
      retryAttempts = 3,
      retryDelay = 1000,
    } = options;

    return async (args, api, extraOptions) => {
      const startTime = performance.now();
      const cacheKey = this.generateCacheKey(args, extraOptions);

      try {
        // Try cache first for GET requests
        if (enableCache && this.isGetRequest(args)) {
          const cached = await this.cacheService.get(cacheKey);
          if (cached) {
            if (enablePerformanceMonitoring) {
              this.performanceService.recordMetric({
                name: 'cache_hit',
                value: 1,
                unit: 'count',
                timestamp: Date.now(),
                context: { endpoint: args.url },
              });
            }
            return { data: cached };
          }
        }

        // Perform the actual request
        const result = await this.executeWithRetry(
          baseQuery,
          args,
          api,
          extraOptions,
          retryAttempts,
          retryDelay
        );

        // Cache successful GET responses
        if (enableCache && result.data && this.isGetRequest(args)) {
          await this.cacheService.set(cacheKey, result.data, { expiry: cacheExpiry });
        }

        // Record performance metrics
        if (enablePerformanceMonitoring) {
          const duration = performance.now() - startTime;
          this.performanceService.recordMetric({
            name: 'api_response_time',
            value: duration,
            unit: 'ms',
            timestamp: Date.now(),
            context: { 
              endpoint: args.url,
              method: args.method || 'GET',
              success: true,
            },
          });

          this.performanceService.recordMetric({
            name: 'cache_miss',
            value: 1,
            unit: 'count',
            timestamp: Date.now(),
            context: { endpoint: args.url },
          });
        }

        return result;

      } catch (error) {
        // Record error metrics
        if (enablePerformanceMonitoring) {
          const duration = performance.now() - startTime;
          this.performanceService.recordMetric({
            name: 'api_response_time',
            value: duration,
            unit: 'ms',
            timestamp: Date.now(),
            context: { 
              endpoint: args.url,
              method: args.method || 'GET',
              success: false,
            },
          });
        }

        // Handle error with error service
        this.errorService.handleNetworkError(error, {
          endpoint: args.url,
          method: args.method,
        });

        throw error;
      }
    };
  }

  // Execute request with retry logic
  private async executeWithRetry(
    baseQuery: BaseQueryFn,
    args: any,
    api: any,
    extraOptions: any,
    attempts: number,
    delay: number
  ): Promise<any> {
    let lastError: any;

    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const result = await baseQuery(args, api, extraOptions);
        
        if (result.error) {
          throw result.error;
        }
        
        return result;
      } catch (error) {
        lastError = error;
        
        // Don't retry on client errors (4xx)
        if (this.isClientError(error)) {
          throw error;
        }
        
        // Retry on server errors (5xx) and network errors
        if (attempt < attempts) {
          await this.delay(delay * attempt); // Exponential backoff
          continue;
        }
      }
    }

    throw lastError;
  }

  // Generate cache key from request args
  private generateCacheKey(args: any, extraOptions: any): string {
    const keyData = {
      url: args.url,
      method: args.method || 'GET',
      params: args.params,
      body: args.body,
    };
    
    return btoa(JSON.stringify(keyData)).replace(/[^a-zA-Z0-9]/g, '');
  }

  // Check if request is a GET request
  private isGetRequest(args: any): boolean {
    return !args.method || args.method.toUpperCase() === 'GET';
  }

  // Check if error is a client error (4xx)
  private isClientError(error: any): boolean {
    if (error && typeof error === 'object' && 'status' in error) {
      const status = (error as FetchBaseQueryError).status;
      return typeof status === 'number' && status >= 400 && status < 500;
    }
    return false;
  }

  // Delay helper
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Batch request optimization
  async batchRequests<T>(requests: Array<{
    key: string;
    request: () => Promise<T>;
    cacheExpiry?: number;
  }>): Promise<Map<string, T>> {
    const results = new Map<string, T>();
    const uncachedRequests: Array<{ key: string; request: () => Promise<T>; cacheExpiry?: number }> = [];

    // Check cache first
    for (const { key, request, cacheExpiry } of requests) {
      const cached = await this.cacheService.get<T>(key);
      if (cached) {
        results.set(key, cached);
      } else {
        uncachedRequests.push({ key, request, cacheExpiry });
      }
    }

    // Execute uncached requests in parallel
    if (uncachedRequests.length > 0) {
      const promises = uncachedRequests.map(async ({ key, request, cacheExpiry }) => {
        try {
          const data = await request();
          results.set(key, data);
          
          // Cache the result
          if (cacheExpiry) {
            await this.cacheService.set(key, data, { expiry: cacheExpiry });
          }
          
          return { key, data, success: true };
        } catch (error) {
          console.error(`Batch request failed for ${key}:`, error);
          return { key, error, success: false };
        }
      });

      await Promise.all(promises);
    }

    return results;
  }

  // Preload data for better UX
  async preloadData<T>(keys: string[], fetcher: (key: string) => Promise<T>): Promise<void> {
    const promises = keys.map(key => 
      this.cacheService.preload(key, () => fetcher(key))
    );
    
    await Promise.all(promises);
  }

  // Invalidate cache by pattern
  async invalidateCache(pattern: string): Promise<void> {
    const stats = await this.cacheService.getPersistentCacheStats();
    const keysToInvalidate = stats.keys.filter(key => key.includes(pattern));
    
    const promises = keysToInvalidate.map(key => this.cacheService.remove(key));
    await Promise.all(promises);
  }

  // Get cache statistics
  async getCacheStats(): Promise<{
    memorySize: number;
    persistentSize: number;
    hitRate: number;
  }> {
    const memoryStats = this.performanceService.getMemoryCacheStats();
    const persistentStats = await this.cacheService.getPersistentCacheStats();
    
    const hitMetrics = this.performanceService.getMetrics('cache_hit');
    const missMetrics = this.performanceService.getMetrics('cache_miss');
    
    const totalRequests = hitMetrics.length + missMetrics.length;
    const hitRate = totalRequests > 0 ? (hitMetrics.length / totalRequests) * 100 : 0;
    
    return {
      memorySize: memoryStats.size,
      persistentSize: persistentStats.size,
      hitRate,
    };
  }

  // Optimize cache based on usage patterns
  async optimizeCache(): Promise<void> {
    // Clean expired items
    await this.cacheService.cleanExpired();
    
    // Get cache statistics
    const stats = await this.getCacheStats();
    
    // If hit rate is low, consider increasing cache expiry
    if (stats.hitRate < 50) {
      console.warn('Low cache hit rate detected. Consider increasing cache expiry.');
    }
    
    // If cache is too large, clean old items
    if (stats.persistentSize > 500) {
      console.warn('Large cache size detected. Consider cleaning old items.');
      // Implement cache cleanup logic here
    }
  }
}

export default OptimizedApiService;