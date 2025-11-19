import { useEffect, useRef, useCallback } from 'react';
import { PerformanceService } from '@/services/performanceService';

interface UsePerformanceMonitorOptions {
  componentName?: string;
  trackRenderTime?: boolean;
  trackMemoryUsage?: boolean;
  trackUserInteractions?: boolean;
  enableMetrics?: boolean;
}

export const usePerformanceMonitor = (options: UsePerformanceMonitorOptions = {}) => {
  const {
    componentName = 'UnknownComponent',
    trackRenderTime = true,
    trackMemoryUsage = false,
    trackUserInteractions = true,
    enableMetrics = __DEV__, // Only enable in development by default
  } = options;

  const performanceService = PerformanceService.getInstance();
  const renderStartTime = useRef<number>(0);
  const interactionCount = useRef<number>(0);

  // Track render time
  useEffect(() => {
    if (!enableMetrics || !trackRenderTime) return;

    renderStartTime.current = performance.now();

    return () => {
      if (renderStartTime.current) {
        const renderTime = performance.now() - renderStartTime.current;
        performanceService.recordMetric({
          name: 'component_render_time',
          value: renderTime,
          unit: 'ms',
          timestamp: Date.now(),
          context: { component: componentName },
        });
      }
    };
  }, [componentName, enableMetrics, trackRenderTime]);

  // Track memory usage periodically
  useEffect(() => {
    if (!enableMetrics || !trackMemoryUsage) return;

    const interval = setInterval(async () => {
      const memoryUsage = await performanceService.getMemoryUsage();
      performanceService.recordMetric({
        name: 'memory_usage',
        value: memoryUsage,
        unit: 'bytes',
        timestamp: Date.now(),
        context: { component: componentName },
      });
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [componentName, enableMetrics, trackMemoryUsage]);

  // Track user interactions
  const trackInteraction = useCallback((actionName: string, additionalContext?: Record<string, any>) => {
    if (!enableMetrics || !trackUserInteractions) return;

    interactionCount.current += 1;
    
    performanceService.recordMetric({
      name: 'user_interaction',
      value: interactionCount.current,
      unit: 'count',
      timestamp: Date.now(),
      context: { 
        component: componentName,
        action: actionName,
        ...additionalContext,
      },
    });
  }, [componentName, enableMetrics, trackUserInteractions]);

  // Track async operations
  const trackAsyncOperation = useCallback(async <T>(
    operationName: string,
    operation: () => Promise<T>,
    additionalContext?: Record<string, any>
  ): Promise<T> => {
    if (!enableMetrics) {
      return operation();
    }

    return performanceService.measureFunction(
      `${componentName}_${operationName}`,
      operation,
      { component: componentName, ...additionalContext }
    );
  }, [componentName, enableMetrics]);

  // Track custom metrics
  const trackMetric = useCallback((
    name: string,
    value: number,
    unit: 'ms' | 'bytes' | 'count' | 'percentage',
    additionalContext?: Record<string, any>
  ) => {
    if (!enableMetrics) return;

    performanceService.recordMetric({
      name: `${componentName}_${name}`,
      value,
      unit,
      timestamp: Date.now(),
      context: { component: componentName, ...additionalContext },
    });
  }, [componentName, enableMetrics]);

  // Get performance stats for this component
  const getComponentStats = useCallback(() => {
    if (!enableMetrics) return null;

    const renderStats = performanceService.getMetricStats('component_render_time');
    const memoryStats = performanceService.getMetricStats('memory_usage');
    const interactionStats = performanceService.getMetricStats('user_interaction');

    return {
      render: renderStats,
      memory: memoryStats,
      interactions: interactionStats,
      totalInteractions: interactionCount.current,
    };
  }, [componentName, enableMetrics]);

  return {
    trackInteraction,
    trackAsyncOperation,
    trackMetric,
    getComponentStats,
  };
};

// Hook for monitoring API calls
export const useApiPerformanceMonitor = () => {
  const performanceService = PerformanceService.getInstance();

  const trackApiCall = useCallback(async <T>(
    apiName: string,
    apiCall: () => Promise<T>,
    additionalContext?: Record<string, any>
  ): Promise<T> => {
    return performanceService.measureFunction(
      `api_${apiName}`,
      apiCall,
      additionalContext
    );
  }, []);

  const getApiStats = useCallback((apiName?: string) => {
    const metricName = apiName ? `api_${apiName}` : 'api_response_time';
    return performanceService.getMetricStats(metricName);
  }, []);

  return {
    trackApiCall,
    getApiStats,
  };
};

// Hook for monitoring cache performance
export const useCachePerformanceMonitor = () => {
  const performanceService = PerformanceService.getInstance();

  const trackCacheHit = useCallback((cacheKey: string, additionalContext?: Record<string, any>) => {
    performanceService.recordMetric({
      name: 'cache_hit',
      value: 1,
      unit: 'count',
      timestamp: Date.now(),
      context: { cacheKey, ...additionalContext },
    });
  }, []);

  const trackCacheMiss = useCallback((cacheKey: string, additionalContext?: Record<string, any>) => {
    performanceService.recordMetric({
      name: 'cache_miss',
      value: 1,
      unit: 'count',
      timestamp: Date.now(),
      context: { cacheKey, ...additionalContext },
    });
  }, []);

  const getCacheStats = useCallback(() => {
    const hitStats = performanceService.getMetricStats('cache_hit');
    const missStats = performanceService.getMetricStats('cache_miss');
    
    const totalHits = hitStats?.count || 0;
    const totalMisses = missStats?.count || 0;
    const totalRequests = totalHits + totalMisses;
    const hitRate = totalRequests > 0 ? (totalHits / totalRequests) * 100 : 0;

    return {
      hitRate,
      totalHits,
      totalMisses,
      totalRequests,
      hitStats,
      missStats,
    };
  }, []);

  return {
    trackCacheHit,
    trackCacheMiss,
    getCacheStats,
  };
};

export default usePerformanceMonitor;