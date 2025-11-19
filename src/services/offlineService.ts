import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';

export interface OfflineQueueItem {
  id: string;
  type: 'create' | 'update' | 'delete';
  endpoint: string;
  data: any;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface SyncResult {
  success: boolean;
  syncedItems: number;
  failedItems: number;
  errors: string[];
}

class OfflineService {
  private static instance: OfflineService;
  private queue: OfflineQueueItem[] = [];
  private isOnline = true;
  private isSyncing = false;
  private listeners: Array<(isOnline: boolean) => void> = [];
  private syncListeners: Array<(result: SyncResult) => void> = [];

  static getInstance(): OfflineService {
    if (!OfflineService.instance) {
      OfflineService.instance = new OfflineService();
    }
    return OfflineService.instance;
  }

  constructor() {
    this.initializeNetworkMonitoring();
    this.loadQueue();
  }

  // Initialize network monitoring
  private async initializeNetworkMonitoring(): Promise<void> {
    try {
      // Check initial network state
      const networkState = await Network.getNetworkStateAsync();
      this.isOnline = networkState.isConnected ?? true;

      // Set up interval to check network status periodically
      // expo-network doesn't have event listeners like NetInfo, so we poll
      setInterval(async () => {
        try {
          const currentNetworkState = await Network.getNetworkStateAsync();
          const wasOnline = this.isOnline;
          this.isOnline = currentNetworkState.isConnected ?? true;

          if (!wasOnline && this.isOnline) {
            // Network restored, try to sync
            this.syncQueue();
          }

          if (wasOnline !== this.isOnline) {
            this.notifyListeners(this.isOnline);
          }
        } catch (error) {
          console.warn('Failed to check network status:', error);
        }
      }, 5000); // Check every 5 seconds
    } catch (error) {
      console.warn('Failed to initialize network monitoring:', error);
    }
  }

  // Add operation to queue
  async addToQueue(
    type: OfflineQueueItem['type'],
    endpoint: string,
    data: any,
    maxRetries = 3
  ): Promise<string> {
    const queueItem: OfflineQueueItem = {
      id: this.generateId(),
      type,
      endpoint,
      data,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries,
    };

    this.queue.push(queueItem);
    await this.saveQueue();

    return queueItem.id;
  }

  // Remove item from queue
  async removeFromQueue(itemId: string): Promise<void> {
    this.queue = this.queue.filter(item => item.id !== itemId);
    await this.saveQueue();
  }

  // Sync queue with server
  async syncQueue(): Promise<SyncResult> {
    if (this.isSyncing || !this.isOnline || this.queue.length === 0) {
      return {
        success: true,
        syncedItems: 0,
        failedItems: 0,
        errors: [],
      };
    }

    this.isSyncing = true;

    const result: SyncResult = {
      success: true,
      syncedItems: 0,
      failedItems: 0,
      errors: [],
    };

    try {
      const itemsToSync = [...this.queue];
      
      for (const item of itemsToSync) {
        try {
          await this.syncItem(item);
          await this.removeFromQueue(item.id);
          result.syncedItems++;
        } catch (error) {
          item.retryCount++;
          
          if (item.retryCount >= item.maxRetries) {
            await this.removeFromQueue(item.id);
            result.failedItems++;
            result.errors.push(`Failed to sync ${item.type} ${item.endpoint}: ${error.message}`);
          } else {
            result.errors.push(`Retry ${item.retryCount}/${item.maxRetries} for ${item.type} ${item.endpoint}`);
          }
        }
      }

      await this.saveQueue();
    } catch (error) {
      result.success = false;
      result.errors.push(`Sync failed: ${error.message}`);
    } finally {
      this.isSyncing = false;
      this.notifySyncListeners(result);
    }

    return result;
  }

  // Sync individual item
  private async syncItem(item: OfflineQueueItem): Promise<void> {
    const { type, endpoint, data } = item;

    switch (type) {
      case 'create':
        return this.createItem(endpoint, data);
      case 'update':
        return this.updateItem(endpoint, data);
      case 'delete':
        return this.deleteItem(endpoint, data);
      default:
        throw new Error(`Unknown sync type: ${type}`);
    }
  }

  // HTTP methods for syncing
  private async createItem(endpoint: string, data: any): Promise<void> {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Create failed: ${response.status}`);
    }
  }

  private async updateItem(endpoint: string, data: any): Promise<void> {
    const response = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Update failed: ${response.status}`);
    }
  }

  private async deleteItem(endpoint: string, data: any): Promise<void> {
    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Delete failed: ${response.status}`);
    }
  }

  // Get queue status
  getQueueStatus(): {
    itemCount: number;
    isOnline: boolean;
    isSyncing: boolean;
    oldestItem: number | null;
  } {
    const oldestItem = this.queue.length > 0 
      ? Math.min(...this.queue.map(item => item.timestamp))
      : null;

    return {
      itemCount: this.queue.length,
      isOnline: this.isOnline,
      isSyncing: this.isSyncing,
      oldestItem,
    };
  }

  // Get queue items
  getQueueItems(): OfflineQueueItem[] {
    return [...this.queue];
  }

  // Clear queue
  async clearQueue(): Promise<void> {
    this.queue = [];
    await this.saveQueue();
  }

  // Save queue to storage
  private async saveQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem('offline_queue', JSON.stringify(this.queue));
    } catch (error) {
      console.warn('Failed to save queue:', error);
    }
  }

  // Load queue from storage
  private async loadQueue(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('offline_queue');
      if (stored) {
        this.queue = JSON.parse(stored);
      }
    } catch (error) {
      console.warn('Failed to load queue:', error);
    }
  }

  // Network status listeners
  addNetworkListener(listener: (isOnline: boolean) => void): void {
    this.listeners.push(listener);
  }

  removeNetworkListener(listener: (isOnline: boolean) => void): void {
    this.listeners = this.listeners.filter(l => l !== listener);
  }

  private notifyListeners(isOnline: boolean): void {
    this.listeners.forEach(listener => listener(isOnline));
  }

  // Sync status listeners
  addSyncListener(listener: (result: SyncResult) => void): void {
    this.syncListeners.push(listener);
  }

  removeSyncListener(listener: (result: SyncResult) => void): void {
    this.syncListeners = this.syncListeners.filter(l => l !== listener);
  }

  private notifySyncListeners(result: SyncResult): void {
    this.syncListeners.forEach(listener => listener(result));
  }

  // Get online status
  isNetworkAvailable(): boolean {
    return this.isOnline;
  }

  // Force sync
  async forceSync(): Promise<SyncResult> {
    return this.syncQueue();
  }

  // Retry failed items
  async retryFailedItems(): Promise<SyncResult> {
    const failedItems = this.queue.filter(item => item.retryCount > 0);
    
    // Reset retry count for failed items
    failedItems.forEach(item => {
      item.retryCount = 0;
    });

    return this.syncQueue();
  }

  // Get offline statistics
  async getOfflineStats(): Promise<{
    queueSize: number;
    lastSyncTime: number | null;
    totalSyncedItems: number;
    totalFailedItems: number;
  }> {
    const lastSyncTime = await AsyncStorage.getItem('last_sync_time');
    const totalSyncedItems = await AsyncStorage.getItem('total_synced_items');
    const totalFailedItems = await AsyncStorage.getItem('total_failed_items');

    return {
      queueSize: this.queue.length,
      lastSyncTime: lastSyncTime ? parseInt(lastSyncTime) : null,
      totalSyncedItems: totalSyncedItems ? parseInt(totalSyncedItems) : 0,
      totalFailedItems: totalFailedItems ? parseInt(totalFailedItems) : 0,
    };
  }

  // Update sync statistics
  private async updateSyncStats(synced: number, failed: number): Promise<void> {
    try {
      const stats = await this.getOfflineStats();
      const newSynced = stats.totalSyncedItems + synced;
      const newFailed = stats.totalFailedItems + failed;

      await AsyncStorage.setItem('last_sync_time', Date.now().toString());
      await AsyncStorage.setItem('total_synced_items', newSynced.toString());
      await AsyncStorage.setItem('total_failed_items', newFailed.toString());
    } catch (error) {
      console.warn('Failed to update sync stats:', error);
    }
  }

  // Generate unique ID
  private generateId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Clean old queue items (older than 7 days)
  async cleanOldItems(): Promise<void> {
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    this.queue = this.queue.filter(item => item.timestamp > sevenDaysAgo);
    await this.saveQueue();
  }

  // Export queue for debugging
  exportQueue(): string {
    return JSON.stringify({
      queue: this.queue,
      isOnline: this.isOnline,
      isSyncing: this.isSyncing,
      exportedAt: Date.now(),
    }, null, 2);
  }
}

export default OfflineService;