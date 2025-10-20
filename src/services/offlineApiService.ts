import { BaseQueryFn } from '@reduxjs/toolkit/query';
import { FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import OfflineService from './offlineService';
import CacheService from './cacheService';

interface OfflineApiOptions {
  enableOfflineMode?: boolean;
  cacheOfflineData?: boolean;
  syncOnReconnect?: boolean;
}

class OfflineApiService {
  private static instance: OfflineApiService;
  private offlineService: OfflineService;
  private cacheService: CacheService;

  static getInstance(): OfflineApiService {
    if (!OfflineApiService.instance) {
      OfflineApiService.instance = new OfflineApiService();
    }
    return OfflineApiService.instance;
  }

  constructor() {
    this.offlineService = OfflineService.getInstance();
    this.cacheService = CacheService.getInstance();
  }

  // Create offline-aware base query
  createOfflineBaseQuery(
    baseQuery: BaseQueryFn,
    options: OfflineApiOptions = {}
  ): BaseQueryFn {
    const {
      enableOfflineMode = true,
      cacheOfflineData = true,
      syncOnReconnect = true,
    } = options;

    return async (args, api, extraOptions) => {
      const isOnline = this.offlineService.isNetworkAvailable();

      // If offline and this is a GET request, try cache
      if (!isOnline && this.isGetRequest(args)) {
        const cached = await this.cacheService.get(this.getCacheKey(args));
        if (cached) {
          return { data: cached };
        }

        // Return offline error if no cache
        return {
          error: {
            status: 'OFFLINE',
            data: {
              message: 'No internet connection and no cached data available',
              offline: true,
            },
          } as FetchBaseQueryError,
        };
      }

      // If offline and this is a mutation, queue it
      if (!isOnline && !this.isGetRequest(args) && enableOfflineMode) {
        await this.queueMutation(args, api, extraOptions);
        
        // Return optimistic response if available
        const optimisticResponse = this.getOptimisticResponse(args, extraOptions);
        if (optimisticResponse) {
          return { data: optimisticResponse };
        }

        return {
          error: {
            status: 'OFFLINE',
            data: {
              message: 'Operation queued for sync when online',
              offline: true,
              queued: true,
            },
          } as FetchBaseQueryError,
        };
      }

      // Online - proceed with normal request
      try {
        const result = await baseQuery(args, api, extraOptions);

        // Cache successful GET responses
        if (result.data && this.isGetRequest(args) && cacheOfflineData) {
          await this.cacheService.set(this.getCacheKey(args), result.data, {
            expiry: 10 * 60 * 1000, // 10 minutes
          });
        }

        return result;
      } catch (error) {
        // If request fails and offline mode is enabled, queue mutations
        if (!this.isGetRequest(args) && enableOfflineMode) {
          await this.queueMutation(args, api, extraOptions);
        }

        throw error;
      }
    };
  }

  // Queue mutation for offline sync
  private async queueMutation(args: any, api: any, extraOptions: any): Promise<void> {
    const { method, url, body } = args;
    
    let type: 'create' | 'update' | 'delete';
    
    switch (method?.toUpperCase()) {
      case 'POST':
        type = 'create';
        break;
      case 'PUT':
      case 'PATCH':
        type = 'update';
        break;
      case 'DELETE':
        type = 'delete';
        break;
      default:
        return; // Don't queue unknown methods
    }

    await this.offlineService.addToQueue(type, url, body);
  }

  // Check if request is GET
  private isGetRequest(args: any): boolean {
    return !args.method || args.method.toUpperCase() === 'GET';
  }

  // Generate cache key
  private getCacheKey(args: any): string {
    return `api_${btoa(JSON.stringify(args)).replace(/[^a-zA-Z0-9]/g, '')}`;
  }

  // Get optimistic response for offline mutations
  private getOptimisticResponse(args: any, extraOptions: any): any {
    // Return optimistic response if provided in extra options
    if (extraOptions?.optimisticResponse) {
      return extraOptions.optimisticResponse;
    }

    // Generate basic optimistic response for common operations
    const { method, body } = args;
    
    switch (method?.toUpperCase()) {
      case 'POST':
        return {
          id: `temp_${Date.now()}`,
          ...body,
          createdAt: new Date().toISOString(),
          __optimistic: true,
        };
      case 'PUT':
      case 'PATCH':
        return {
          ...body,
          updatedAt: new Date().toISOString(),
          __optimistic: true,
        };
      default:
        return null;
    }
  }

  // Get offline status
  getOfflineStatus(): {
    isOnline: boolean;
    queueSize: number;
    isSyncing: boolean;
  } {
    const queueStatus = this.offlineService.getQueueStatus();
    
    return {
      isOnline: queueStatus.isOnline,
      queueSize: queueStatus.itemCount,
      isSyncing: queueStatus.isSyncing,
    };
  }

  // Force sync offline operations
  async forceSync(): Promise<{
    success: boolean;
    syncedItems: number;
    failedItems: number;
    errors: string[];
  }> {
    return this.offlineService.forceSync();
  }

  // Get offline queue items
  getOfflineQueue(): any[] {
    return this.offlineService.getQueueItems();
  }

  // Clear offline queue
  async clearOfflineQueue(): Promise<void> {
    await this.offlineService.clearQueue();
  }

  // Add network status listener
  addNetworkListener(listener: (isOnline: boolean) => void): void {
    this.offlineService.addNetworkListener(listener);
  }

  // Remove network status listener
  removeNetworkListener(listener: (isOnline: boolean) => void): void {
    this.offlineService.removeNetworkListener(listener);
  }

  // Add sync listener
  addSyncListener(listener: (result: any) => void): void {
    this.offlineService.addSyncListener(listener);
  }

  // Remove sync listener
  removeSyncListener(listener: (result: any) => void): void {
    this.offlineService.removeSyncListener(listener);
  }

  // Get offline statistics
  async getOfflineStats(): Promise<{
    queueSize: number;
    lastSyncTime: number | null;
    totalSyncedItems: number;
    totalFailedItems: number;
  }> {
    return this.offlineService.getOfflineStats();
  }

  // Retry failed operations
  async retryFailedOperations(): Promise<any> {
    return this.offlineService.retryFailedItems();
  }

  // Clean old offline data
  async cleanOfflineData(): Promise<void> {
    await this.offlineService.cleanOldItems();
    await this.cacheService.cleanExpired();
  }

  // Export offline data for debugging
  exportOfflineData(): string {
    return this.offlineService.exportQueue();
  }
}

export default OfflineApiService;