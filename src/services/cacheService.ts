import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CacheItem<T = any> {
  data: T;
  timestamp: number;
  expiry: number;
  key: string;
}

export interface CacheOptions {
  expiry?: number; // in milliseconds
  compress?: boolean;
  encrypt?: boolean;
}

class CacheService {
  private static instance: CacheService;
  private memoryCache: Map<string, CacheItem> = new Map();
  private readonly DEFAULT_EXPIRY = 5 * 60 * 1000; // 5 minutes
  private readonly MAX_MEMORY_CACHE_SIZE = 100;

  static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  // Set cache item
  async set<T>(
    key: string, 
    data: T, 
    options: CacheOptions = {}
  ): Promise<void> {
    const expiry = options.expiry || this.DEFAULT_EXPIRY;
    const cacheItem: CacheItem<T> = {
      data,
      timestamp: Date.now(),
      expiry,
      key,
    };

    // Set in memory cache
    this.setMemoryCache(key, cacheItem);

    // Set in persistent cache
    try {
      const serializedItem = JSON.stringify(cacheItem);
      await AsyncStorage.setItem(`cache_${key}`, serializedItem);
    } catch (error) {
      console.warn('Failed to cache data to AsyncStorage:', error);
    }
  }

  // Get cache item
  async get<T>(key: string): Promise<T | null> {
    // Try memory cache first
    const memoryItem = this.getMemoryCache<T>(key);
    if (memoryItem) {
      return memoryItem;
    }

    // Try persistent cache
    try {
      const serializedItem = await AsyncStorage.getItem(`cache_${key}`);
      if (serializedItem) {
        const cacheItem: CacheItem<T> = JSON.parse(serializedItem);
        
        if (this.isExpired(cacheItem)) {
          await this.remove(key);
          return null;
        }

        // Restore to memory cache
        this.setMemoryCache(key, cacheItem);
        return cacheItem.data;
      }
    } catch (error) {
      console.warn('Failed to retrieve cached data:', error);
    }

    return null;
  }

  // Remove cache item
  async remove(key: string): Promise<void> {
    // Remove from memory cache
    this.memoryCache.delete(key);

    // Remove from persistent cache
    try {
      await AsyncStorage.removeItem(`cache_${key}`);
    } catch (error) {
      console.warn('Failed to remove cached data:', error);
    }
  }

  // Clear all cache
  async clear(): Promise<void> {
    // Clear memory cache
    this.memoryCache.clear();

    // Clear persistent cache
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith('cache_'));
      await AsyncStorage.multiRemove(cacheKeys);
    } catch (error) {
      console.warn('Failed to clear cache:', error);
    }
  }

  // Get cache size
  async getCacheSize(): Promise<number> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith('cache_'));
      return cacheKeys.length;
    } catch (error) {
      console.warn('Failed to get cache size:', error);
      return 0;
    }
  }

  // Clean expired items
  async cleanExpired(): Promise<void> {
    // Clean memory cache
    for (const [key, item] of this.memoryCache.entries()) {
      if (this.isExpired(item)) {
        this.memoryCache.delete(key);
      }
    }

    // Clean persistent cache
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith('cache_'));
      
      for (const cacheKey of cacheKeys) {
        const serializedItem = await AsyncStorage.getItem(cacheKey);
        if (serializedItem) {
          const cacheItem: CacheItem = JSON.parse(serializedItem);
          if (this.isExpired(cacheItem)) {
            await AsyncStorage.removeItem(cacheKey);
          }
        }
      }
    } catch (error) {
      console.warn('Failed to clean expired cache:', error);
    }
  }

  // Get or set pattern (cache-aside)
  async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> {
    // Try to get from cache first
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // Fetch fresh data
    try {
      const data = await fetcher();
      await this.set(key, data, options);
      return data;
    } catch (error) {
      // If fetch fails and we have stale cache, return it
      const stale = await this.get<T>(`${key}_stale`);
      if (stale !== null) {
        console.warn('Using stale cache due to fetch error:', error);
        return stale;
      }
      throw error;
    }
  }

  // Cache with stale-while-revalidate
  async getWithStale<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<{ data: T; isStale: boolean }> {
    const cached = await this.get<T>(key);
    
    if (cached !== null) {
      // Check if it's stale
      const memoryItem = this.memoryCache.get(key);
      const isStale = memoryItem ? this.isExpired(memoryItem) : false;
      
      // Trigger background refresh if stale
      if (isStale) {
        this.backgroundRefresh(key, fetcher, options);
      }
      
      return { data: cached, isStale };
    }

    // No cache, fetch immediately
    try {
      const data = await fetcher();
      await this.set(key, data, options);
      return { data, isStale: false };
    } catch (error) {
      throw error;
    }
  }

  // Preload cache
  async preload<T>(key: string, fetcher: () => Promise<T>, options: CacheOptions = {}): Promise<void> {
    try {
      const data = await fetcher();
      await this.set(key, data, options);
    } catch (error) {
      console.warn('Failed to preload cache:', error);
    }
  }

  // Batch operations
  async setBatch<T>(items: Array<{ key: string; data: T; options?: CacheOptions }>): Promise<void> {
    const promises = items.map(item => this.set(item.key, item.data, item.options));
    await Promise.all(promises);
  }

  async getBatch<T>(keys: string[]): Promise<Array<{ key: string; data: T | null }>> {
    const promises = keys.map(async key => ({
      key,
      data: await this.get<T>(key),
    }));
    return Promise.all(promises);
  }

  // Memory cache management
  private setMemoryCache<T>(key: string, item: CacheItem<T>): void {
    // Check if we need to evict items
    if (this.memoryCache.size >= this.MAX_MEMORY_CACHE_SIZE) {
      this.evictOldestMemoryItem();
    }
    
    this.memoryCache.set(key, item);
  }

  private getMemoryCache<T>(key: string): T | null {
    const item = this.memoryCache.get(key);
    if (!item) return null;
    
    if (this.isExpired(item)) {
      this.memoryCache.delete(key);
      return null;
    }
    
    return item.data;
  }

  private evictOldestMemoryItem(): void {
    let oldestKey = '';
    let oldestTimestamp = Date.now();
    
    for (const [key, item] of this.memoryCache.entries()) {
      if (item.timestamp < oldestTimestamp) {
        oldestTimestamp = item.timestamp;
        oldestKey = key;
      }
    }
    
    if (oldestKey) {
      this.memoryCache.delete(oldestKey);
    }
  }

  private isExpired(item: CacheItem): boolean {
    return Date.now() - item.timestamp > item.expiry;
  }

  private async backgroundRefresh<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: CacheOptions
  ): Promise<void> {
    try {
      const data = await fetcher();
      await this.set(key, data, options);
    } catch (error) {
      console.warn('Background refresh failed:', error);
    }
  }

  // Cache statistics
  getMemoryCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.memoryCache.size,
      keys: Array.from(this.memoryCache.keys()),
    };
  }

  async getPersistentCacheStats(): Promise<{ size: number; keys: string[] }> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys
        .filter(key => key.startsWith('cache_'))
        .map(key => key.replace('cache_', ''));
      
      return {
        size: cacheKeys.length,
        keys: cacheKeys,
      };
    } catch (error) {
      console.warn('Failed to get persistent cache stats:', error);
      return { size: 0, keys: [] };
    }
  }
}

export default CacheService;