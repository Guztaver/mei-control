import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

export interface SyncQueueItem {
  id: string;
  type: 'transaction' | 'invoice' | 'budget' | 'category' | 'rule';
  action: 'create' | 'update' | 'delete';
  data: any;
  timestamp: string;
  retryCount: number;
  lastError?: string;
  isPending: boolean;
}

export interface OfflineData {
  transactions: any[];
  invoices: any[];
  budgets: any[];
  categories: any[];
  lastSyncTime: string;
  pendingChanges: number;
}

export interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncTime?: string;
  pendingItems: number;
  failedItems: number;
  syncProgress?: number;
}

export const offlineApi = createApi({
  reducerPath: 'offlineApi',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['SyncQueue', 'OfflineData', 'SyncStatus'],
  endpoints: (builder) => ({
    // Sync Queue Management
    getSyncQueue: builder.query<SyncQueueItem[], { 
      isPending?: boolean;
      type?: string;
    }>({
      query: ({ isPending, type }) => ({
        url: 'offline/sync-queue',
        params: { isPending, type },
      }),
      providesTags: ['SyncQueue'],
    }),

    addToSyncQueue: builder.mutation<SyncQueueItem, {
      type: 'transaction' | 'invoice' | 'budget' | 'category' | 'rule';
      action: 'create' | 'update' | 'delete';
      data: any;
    }>({
      query: (data) => ({
        url: 'offline/sync-queue',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['SyncQueue'],
    }),

    removeFromSyncQueue: builder.mutation<void, string>({
      query: (id) => ({
        url: `offline/sync-queue/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['SyncQueue'],
    }),

    retrySyncItem: builder.mutation<SyncQueueItem, string>({
      query: (id) => ({
        url: `offline/sync-queue/${id}/retry`,
        method: 'POST',
      }),
      invalidatesTags: ['SyncQueue'],
    }),

    // Offline Data Management
    getOfflineData: builder.query<OfflineData, void>({
      query: () => ({
        url: 'offline/data',
      }),
      providesTags: ['OfflineData'],
    }),

    cacheForOffline: builder.mutation<void, {
      type: 'transactions' | 'invoices' | 'budgets' | 'categories';
      data: any[];
    }>({
      query: ({ type, data }) => ({
        url: `offline/cache/${type}`,
        method: 'POST',
        body: { data },
      }),
      invalidatesTags: ['OfflineData'],
    }),

    clearOfflineCache: builder.mutation<void, {
      type?: 'transactions' | 'invoices' | 'budgets' | 'categories' | 'all';
    }>({
      query: ({ type }) => ({
        url: 'offline/cache',
        method: 'DELETE',
        params: { type },
      }),
      invalidatesTags: ['OfflineData'],
    }),

    // Sync Operations
    syncToServer: builder.mutation<{
      synced: number;
      failed: number;
      errors: string[];
    }, {
      force?: boolean;
      types?: ('transaction' | 'invoice' | 'budget' | 'category' | 'rule')[];
    }>({
      query: ({ force, types }) => ({
        url: 'offline/sync',
        method: 'POST',
        body: { force, types },
      }),
      invalidatesTags: ['SyncQueue', 'OfflineData'],
    }),

    syncFromServer: builder.mutation<{
      downloaded: {
        transactions: number;
        invoices: number;
        budgets: number;
        categories: number;
      };
      lastSyncTime: string;
    }, {
      lastSyncTime?: string;
      types?: ('transactions' | 'invoices' | 'budgets' | 'categories')[];
    }>({
      query: ({ lastSyncTime, types }) => ({
        url: 'offline/download',
        method: 'POST',
        body: { lastSyncTime, types },
      }),
      invalidatesTags: ['OfflineData'],
    }),

    fullSync: builder.mutation<{
      uploadResult: {
        synced: number;
        failed: number;
        errors: string[];
      };
      downloadResult: {
        transactions: number;
        invoices: number;
        budgets: number;
        categories: number;
      };
      syncTime: string;
    }, void>({
      query: () => ({
        url: 'offline/full-sync',
        method: 'POST',
      }),
      invalidatesTags: ['SyncQueue', 'OfflineData'],
    }),

    // Sync Status
    getSyncStatus: builder.query<SyncStatus, void>({
      query: () => ({
        url: 'offline/status',
      }),
      providesTags: ['SyncStatus'],
    }),

    updateSyncStatus: builder.mutation<SyncStatus, Partial<SyncStatus>>({
      query: (status) => ({
        url: 'offline/status',
        method: 'PUT',
        body: status,
      }),
      invalidatesTags: ['SyncStatus'],
    }),

    // Conflict Resolution
    getConflicts: builder.query<Array<{
      id: string;
      type: string;
      localData: any;
      serverData: any;
      conflictReason: string;
      timestamp: string;
    }>, void>({
      query: () => ({
        url: 'offline/conflicts',
      }),
    }),

    resolveConflict: builder.mutation<void, {
      conflictId: string;
      resolution: 'local' | 'server' | 'merge';
      mergedData?: any;
    }>({
      query: ({ conflictId, resolution, mergedData }) => ({
        url: `offline/conflicts/${conflictId}/resolve`,
        method: 'POST',
        body: { resolution, mergedData },
      }),
    }),

    // Storage Management
    getStorageInfo: builder.query<{
      used: number;
      available: number;
      total: number;
      breakdown: {
        transactions: number;
        invoices: number;
        budgets: number;
        categories: number;
        syncQueue: number;
      };
    }, void>({
      query: () => ({
        url: 'offline/storage',
      }),
    }),

    cleanupStorage: builder.mutation<{
      freedSpace: number;
      itemsRemoved: number;
    }, {
      olderThan?: string;
      types?: string[];
      keepRecent?: number;
    }>({
      query: (options) => ({
        url: 'offline/cleanup',
        method: 'POST',
        body: options,
      }),
      invalidatesTags: ['OfflineData'],
    }),

    // Export/Import
    exportOfflineData: builder.mutation<{
      data: string;
      timestamp: string;
      version: string;
    }, {
      includeSyncQueue?: boolean;
      format?: 'json' | 'csv';
    }>({
      query: ({ includeSyncQueue, format }) => ({
        url: 'offline/export',
        method: 'POST',
        body: { includeSyncQueue, format },
      }),
    }),

    importOfflineData: builder.mutation<{
      imported: {
        transactions: number;
        invoices: number;
        budgets: number;
        categories: number;
      };
      errors: string[];
    }, {
      data: string;
      mergeStrategy?: 'replace' | 'merge' | 'skip';
    }>({
      query: ({ data, mergeStrategy }) => ({
        url: 'offline/import',
        method: 'POST',
        body: { data, mergeStrategy },
      }),
      invalidatesTags: ['OfflineData', 'SyncQueue'],
    }),
  }),
});

export const {
  useGetSyncQueueQuery,
  useAddToSyncQueueMutation,
  useRemoveFromSyncQueueMutation,
  useRetrySyncItemMutation,
  useGetOfflineDataQuery,
  useCacheForOfflineMutation,
  useClearOfflineCacheMutation,
  useSyncToServerMutation,
  useSyncFromServerMutation,
  useFullSyncMutation,
  useGetSyncStatusQuery,
  useUpdateSyncStatusMutation,
  useGetConflictsQuery,
  useResolveConflictMutation,
  useGetStorageInfoQuery,
  useCleanupStorageMutation,
  useExportOfflineDataMutation,
  useImportOfflineDataMutation,
} = offlineApi;