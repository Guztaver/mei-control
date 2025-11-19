import { Platform } from 'react-native';

export interface PerformanceMetric {
  name: string;
  value: number;
  unit: 'ms' | 'bytes' | 'count' | 'percentage';
  timestamp: number;
  context?: Record<string, any>;
}

export interface PerformanceThreshold {
  name: string;
  warning: number;
  critical: number;
  unit: 'ms' | 'bytes' | 'count' | 'percentage';
}

class PerformanceService {
  private static instance: PerformanceService;
  private metrics: PerformanceMetric[] = [];
  private thresholds: PerformanceThreshold[] = [];
  private timers: Map<string, number> = new Map();
  private readonly MAX_METRICS = 1000;

  static getInstance(): PerformanceService {
    if (!PerformanceService.instance) {
      PerformanceService.instance = new PerformanceService();
      PerformanceService.instance.initializeDefaultThresholds();
    }
    return PerformanceService.instance;
  }

  // Initialize default performance thresholds
  private initializeDefaultThresholds(): void {
    this.thresholds = [
      {
        name: 'api_response_time',
        warning: 2000, // 2 seconds
        critical: 5000, // 5 seconds
        unit: 'ms',
      },
      {
        name: 'screen_render_time',
        warning: 100, // 100ms
        critical: 300, // 300ms
        unit: 'ms',
      },
      {
        name: 'memory_usage',
        warning: 100 * 1024 * 1024, // 100MB
        critical: 200 * 1024 * 1024, // 200MB
        unit: 'bytes',
      },
      {
        name: 'cache_hit_rate',
        warning: 70, // 70%
        critical: 50, // 50%
        unit: 'percentage',
      },
      {
        name: 'error_rate',
        warning: 5, // 5%
        critical: 10, // 10%
        unit: 'percentage',
      },
    ];
  }

  // Start timer
  startTimer(name: string): void {
    this.timers.set(name, performance.now());
  }

  // End timer and record metric
  endTimer(name: string, context?: Record<string, any>): number {
    const startTime = this.timers.get(name);
    if (!startTime) {
      console.warn(`Timer "${name}" was not started`);
      return 0;
    }

    const endTime = performance.now();
    const duration = endTime - startTime;
    
    this.recordMetric({
      name,
      value: duration,
      unit: 'ms',
      timestamp: Date.now(),
      context,
    });

    this.timers.delete(name);
    return duration;
  }

  // Record a metric
  recordMetric(metric: PerformanceMetric): void {
    this.metrics.push(metric);
    
    // Keep only recent metrics
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics.slice(-this.MAX_METRICS);
    }

    // Check thresholds
    this.checkThresholds(metric);

    // Log in development
    if (__DEV__) {
      console.log(`Performance Metric: ${metric.name} = ${metric.value}${metric.unit}`);
    }
  }

  // Measure function execution time
  async measureFunction<T>(
    name: string,
    fn: () => Promise<T>,
    context?: Record<string, any>
  ): Promise<T> {
    const startTime = performance.now();
    
    try {
      const result = await fn();
      const duration = performance.now() - startTime;
      
      this.recordMetric({
        name,
        value: duration,
        unit: 'ms',
        timestamp: Date.now(),
        context,
      });
      
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      
      this.recordMetric({
        name: `${name}_error`,
        value: duration,
        unit: 'ms',
        timestamp: Date.now(),
        context: { ...context, error: error.message },
      });
      
      throw error;
    }
  }

  // Measure synchronous function
  measureSyncFunction<T>(
    name: string,
    fn: () => T,
    context?: Record<string, any>
  ): T {
    const startTime = performance.now();
    
    try {
      const result = fn();
      const duration = performance.now() - startTime;
      
      this.recordMetric({
        name,
        value: duration,
        unit: 'ms',
        timestamp: Date.now(),
        context,
      });
      
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      
      this.recordMetric({
        name: `${name}_error`,
        value: duration,
        unit: 'ms',
        timestamp: Date.now(),
        context: { ...context, error: error.message },
      });
      
      throw error;
    }
  }

  // Get metrics by name
  getMetrics(name?: string, timeRange?: number): PerformanceMetric[] {
    let filtered = this.metrics;
    
    if (name) {
      filtered = filtered.filter(metric => metric.name === name);
    }
    
    if (timeRange) {
      const cutoff = Date.now() - timeRange;
      filtered = filtered.filter(metric => metric.timestamp >= cutoff);
    }
    
    return filtered;
  }

  // Get metric statistics
  getMetricStats(name: string, timeRange?: number): {
    count: number;
    min: number;
    max: number;
    avg: number;
    median: number;
    p95: number;
    p99: number;
  } | null {
    const metrics = this.getMetrics(name, timeRange);
    
    if (metrics.length === 0) {
      return null;
    }
    
    const values = metrics.map(m => m.value).sort((a, b) => a - b);
    const count = values.length;
    const min = values[0];
    const max = values[count - 1];
    const avg = values.reduce((sum, val) => sum + val, 0) / count;
    const median = count % 2 === 0 
      ? (values[count / 2 - 1] + values[count / 2]) / 2 
      : values[Math.floor(count / 2)];
    const p95 = values[Math.floor(count * 0.95)];
    const p99 = values[Math.floor(count * 0.99)];
    
    return { count, min, max, avg, median, p95, p99 };
  }

  // Check performance against thresholds
  private checkThresholds(metric: PerformanceMetric): void {
    const threshold = this.thresholds.find(t => t.name === metric.name);
    if (!threshold) return;

    let level: 'warning' | 'critical' | null = null;
    
    if (metric.value >= threshold.critical) {
      level = 'critical';
    } else if (metric.value >= threshold.warning) {
      level = 'warning';
    }

    if (level) {
      this.handleThresholdViolation(metric, threshold, level);
    }
  }

  // Handle threshold violations
  private handleThresholdViolation(
    metric: PerformanceMetric,
    threshold: PerformanceThreshold,
    level: 'warning' | 'critical'
  ): void {
    const message = `Performance ${level}: ${metric.name} = ${metric.value}${metric.unit} (threshold: ${level} = ${level === 'warning' ? threshold.warning : threshold.critical}${threshold.unit})`;
    
    console.warn(message);
    
    // In production, you might want to send this to a monitoring service
    if (!__DEV__) {
      this.sendAlertToService({
        level,
        metric,
        threshold,
        message,
        timestamp: Date.now(),
      });
    }
  }

  // Send alert to monitoring service
  private async sendAlertToService(alert: {
    level: 'warning' | 'critical';
    metric: PerformanceMetric;
    threshold: PerformanceThreshold;
    message: string;
    timestamp: number;
  }): Promise<void> {
    // In a real app, send to service like Sentry, DataDog, etc.
    console.log('Performance alert sent to service:', alert);
  }

  // Get system performance info
  async getSystemPerformance(): Promise<{
    memoryUsage: number;
    platform: string;
    appVersion: string;
    metrics: PerformanceMetric[];
  }> {
    // Get memory usage (simplified)
    const memoryUsage = await this.getMemoryUsage();
    
    return {
      memoryUsage,
      platform: Platform.OS,
      appVersion: '1.0.0', // Get from app config
      metrics: this.metrics.slice(-10), // Last 10 metrics
    };
  }

  // Get memory usage (simplified implementation)
  public async getMemoryUsage(): Promise<number> {
    // In React Native, you might use a library like 'react-native-performance'
    // For now, return a simulated value
    return 50 * 1024 * 1024; // 50MB
  }

  // Clear metrics
  clearMetrics(): void {
    this.metrics = [];
    this.timers.clear();
  }

  // Export metrics for analysis
  exportMetrics(): string {
    return JSON.stringify({
      metrics: this.metrics,
      thresholds: this.thresholds,
      exportedAt: Date.now(),
    }, null, 2);
  }

  // Performance decorator for methods
  static measure(name?: string) {
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
      const originalMethod = descriptor.value;
      const metricName = name || `${target.constructor.name}.${propertyKey}`;
      
      descriptor.value = async function (...args: any[]) {
        const performanceService = PerformanceService.getInstance();
        return performanceService.measureFunction(
          metricName,
          () => originalMethod.apply(this, args),
          { args: args.length }
        );
      };
      
      return descriptor;
    };
  }

  // React Hook for performance measurement
  static usePerformanceMonitor(componentName: string) {
    const performanceService = PerformanceService.getInstance();
    
    const measureRender = () => {
      const startTime = performance.now();
      
      return () => {
        const duration = performance.now() - startTime;
        performanceService.recordMetric({
          name: 'screen_render_time',
          value: duration,
          unit: 'ms',
          timestamp: Date.now(),
          context: { component: componentName },
        });
      };
    };
    
    return { measureRender };
  }
}

export default PerformanceService;
export { PerformanceService };