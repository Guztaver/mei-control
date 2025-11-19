import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import LocalDataService from '@/services/localDataService';

export interface BankAccount {
  id: string;
  institution: {
    name: string;
    code: string;
    logo?: string;
    type: 'checking' | 'savings' | 'investment' | 'credit';
  };
  account: {
    type: 'checking' | 'savings' | 'investment' | 'credit';
    number: string;
    agency?: string;
    digit?: string;
    name: string;
    balance: number;
    availableBalance?: number;
    currency: string;
  };
  connection: {
    id: string;
    provider: 'plaid' | 'openbanking' | 'manual';
    status: 'connected' | 'disconnected' | 'error' | 'syncing';
    lastSyncAt?: string;
    syncFrequency: 'realtime' | 'hourly' | 'daily' | 'manual';
    autoSync: boolean;
    credentials?: {
      encrypted: boolean;
      lastUpdated: string;
      expiresAt?: string;
    };
  };
  features: {
    transactions: boolean;
    balance: boolean;
    transfers: boolean;
    payments: boolean;
    investments: boolean;
  };
  isActive: boolean;
  isPrimary: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BankTransaction {
  id: string;
  accountId: string;
  externalId?: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  category?: string;
  subcategory?: string;
  date: string;
  postedDate?: string;
  balance?: number;
  runningBalance?: number;
  merchant?: {
    name: string;
    category?: string;
    location?: {
      city: string;
      state: string;
      country: string;
    };
  };
  tags: string[];
  notes?: string;
  attachments: string[];
  isReconciled: boolean;
  internalTransactionId?: string;
  metadata: {
    source: 'bank_sync' | 'manual' | 'import';
    confidence?: number;
    processingStatus?: 'pending' | 'processed' | 'error';
    errorMessage?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface BankSync {
  id: string;
  accountId: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  type: 'full' | 'incremental' | 'manual';
  startDate: string;
  endDate?: string;
  transactionsFound: number;
  transactionsImported: number;
  transactionsUpdated: number;
  errors: string[];
  progress?: number;
  startedAt: string;
  completedAt?: string;
  duration?: number;
}

export interface TransferRequest {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  description?: string;
  scheduledDate?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  fee?: number;
  exchangeRate?: number;
  estimatedArrival?: string;
  externalReference?: string;
  metadata: {
    source: 'internal' | 'external';
    category?: string;
    tags?: string[];
  };
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface BankAnalytics {
  accountId: string;
  period: string;
  totalInflow: number;
  totalOutflow: number;
  netFlow: number;
  transactionCount: number;
  averageTransaction: number;
  largestTransaction: number;
  smallestTransaction: number;
  categoryBreakdown: Array<{
    category: string;
    amount: number;
    count: number;
    percentage: number;
  }>;
  monthlyTrend: Array<{
    month: string;
    inflow: number;
    outflow: number;
    netFlow: number;
    balance: number;
  }>;
  predictions: {
    nextMonthBalance: number;
    cashFlowProjection: Array<{
      date: string;
      projectedBalance: number;
      confidence: number;
    }>;
  };
}

export const bankIntegrationApi = createApi({
  reducerPath: 'bankIntegrationApi',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['BankAccount', 'BankTransaction', 'BankSync', 'Transfer'],
  endpoints: (builder) => ({
    // Bank Account Management
    getBankAccounts: builder.query<BankAccount[], {
      isActive?: boolean;
      institution?: string;
      connectionStatus?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getBankAccounts();
          // Filter locally if needed, but for now just return all
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['BankAccount'],
    }),

    getBankAccount: builder.query<BankAccount, string>({
      queryFn: async (id) => {
        try {
          const data = await LocalDataService.getInstance().getBankAccount(id);
          return { data: data! };
        } catch (error) {
          return { error: { status: 404, statusText: 'Not Found', data: error } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'BankAccount', id }],
    }),

    connectBankAccount: builder.mutation<BankAccount, {
      institutionCode: string;
      credentials: {
        username?: string;
        password?: string;
        apiKey?: string;
        token?: string;
      };
      accountType: string;
      autoSync: boolean;
      syncFrequency: string;
    }>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().connectBankAccount(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankAccount'],
    }),

    disconnectBankAccount: builder.mutation<void, {
      accountId: string;
      reason?: string;
    }>({
      queryFn: async (params) => {
        try {
          await LocalDataService.getInstance().disconnectBankAccount(params);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankAccount'],
    }),

    updateBankAccount: builder.mutation<BankAccount, {
      id: string;
      data: Partial<BankAccount>;
    }>({
      queryFn: async ({ id, data }) => {
        try {
          const result = await LocalDataService.getInstance().updateBankAccount(id, data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'BankAccount', id }],
    }),

    deleteBankAccount: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await LocalDataService.getInstance().deleteBankAccount(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankAccount'],
    }),

    // Transaction Synchronization
    getBankTransactions: builder.query<BankTransaction[], {
      accountId?: string;
      startDate?: string;
      endDate?: string;
      type?: string;
      category?: string;
      isReconciled?: boolean;
      limit?: number;
      offset?: number;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getBankTransactions(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['BankTransaction'],
    }),

    syncBankTransactions: builder.mutation<BankSync, {
      accountId: string;
      type?: 'full' | 'incremental' | 'manual';
      startDate?: string;
      endDate?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().syncBankTransactions(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankTransaction', 'BankSync'],
    }),

    getSyncHistory: builder.query<BankSync[], {
      accountId?: string;
      status?: string;
      limit?: number;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getSyncHistory(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['BankSync'],
    }),

    cancelSync: builder.mutation<BankSync, string>({
      queryFn: async (syncId) => {
        try {
          await LocalDataService.getInstance().cancelSync(syncId);
          return { data: undefined as any }; // Mock return
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankSync'],
    }),

    // Transaction Management
    reconcileTransaction: builder.mutation<BankTransaction, {
      transactionId: string;
      internalTransactionId?: string;
      category?: string;
      notes?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().reconcileTransaction(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankTransaction'],
    }),

    unreconcileTransaction: builder.mutation<BankTransaction, string>({
      queryFn: async (transactionId) => {
        try {
          const data = await LocalDataService.getInstance().unreconcileTransaction(transactionId);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankTransaction'],
    }),

    categorizeTransaction: builder.mutation<BankTransaction, {
      transactionId: string;
      category: string;
      subcategory?: string;
      tags?: string[];
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().categorizeBankTransaction(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankTransaction'],
    }),

    // Transfers
    createTransfer: builder.mutation<TransferRequest, {
      fromAccountId: string;
      toAccountId: string;
      amount: number;
      description?: string;
      scheduledDate?: string;
    }>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().createTransfer(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Transfer', 'BankAccount'],
    }),

    getTransfers: builder.query<TransferRequest[], {
      fromAccountId?: string;
      toAccountId?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
      limit?: number;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getTransfers(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Transfer'],
    }),

    cancelTransfer: builder.mutation<TransferRequest, {
      transferId: string;
      reason?: string;
    }>({
      queryFn: async (params) => {
        try {
          await LocalDataService.getInstance().cancelTransfer(params);
          return { data: undefined as any }; // Mock return
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Transfer'],
    }),

    // Analytics
    getBankAnalytics: builder.query<BankAnalytics, {
      accountId: string;
      startDate: string;
      endDate: string;
      includePredictions?: boolean;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getBankAnalytics(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['BankAccount'],
    }),

    getCrossAccountAnalytics: builder.query<{
      totalBalance: number;
      totalInflow: number;
      totalOutflow: number;
      accounts: Array<{
        accountId: string;
        accountName: string;
        balance: number;
        inflow: number;
        outflow: number;
        percentage: number;
      }>;
      trends: {
        monthlyGrowth: number;
        bestPerformingAccount: string;
        worstPerformingAccount: string;
      };
    }, {
      startDate: string;
      endDate: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getCrossAccountAnalytics(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    // Institution Management
    getSupportedInstitutions: builder.query<Array<{
      code: string;
      name: string;
      logo?: string;
      country: string;
      features: string[];
      connectionTypes: string[];
    }>, {
      country?: string;
      search?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getSupportedInstitutions(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    testConnection: builder.mutation<{
      success: boolean;
      message?: string;
      accounts?: Array<{
        type: string;
        number: string;
        name: string;
        balance: number;
      }>;
    }, {
      institutionCode: string;
      credentials: any;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().testConnection(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    // Batch Operations
    batchCategorizeTransactions: builder.mutation<{
      categorized: number;
      failed: number;
      errors: string[];
    }, {
      transactionIds: string[];
      category: string;
      subcategory?: string;
      tags?: string[];
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().batchCategorizeTransactions(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankTransaction'],
    }),

    batchReconcileTransactions: builder.mutation<{
      reconciled: number;
      failed: number;
      errors: string[];
    }, {
      reconciliations: Array<{
        transactionId: string;
        internalTransactionId?: string;
        notes?: string;
      }>;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().batchReconcileTransactions(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankTransaction'],
    }),

    // Import/Export
    importTransactions: builder.mutation<{
      imported: number;
      failed: number;
      errors: string[];
    }, {
      accountId: string;
      format: 'ofx' | 'qif' | 'csv' | 'xlsx';
      data: string;
      mapping?: Record<string, string>;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().importTransactions(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BankTransaction'],
    }),

    exportTransactions: builder.mutation<{
      url: string;
      expiresAt: string;
    }, {
      accountId?: string;
      startDate?: string;
      endDate?: string;
      format: 'csv' | 'xlsx' | 'ofx' | 'qif';
      includeReconciled?: boolean;
      includeUnreconciled?: boolean;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().exportTransactions(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),
  }),
});

export const {
  useGetBankAccountsQuery,
  useGetBankAccountQuery,
  useConnectBankAccountMutation,
  useDisconnectBankAccountMutation,
  useUpdateBankAccountMutation,
  useDeleteBankAccountMutation,
  useGetBankTransactionsQuery,
  useSyncBankTransactionsMutation,
  useGetSyncHistoryQuery,
  useCancelSyncMutation,
  useReconcileTransactionMutation,
  useUnreconcileTransactionMutation,
  useCategorizeTransactionMutation,
  useCreateTransferMutation,
  useGetTransfersQuery,
  useCancelTransferMutation,
  useGetBankAnalyticsQuery,
  useGetCrossAccountAnalyticsQuery,
  useGetSupportedInstitutionsQuery,
  useTestConnectionMutation,
  useBatchCategorizeTransactionsMutation,
  useBatchReconcileTransactionsMutation,
  useImportTransactionsMutation,
  useExportTransactionsMutation,
} = bankIntegrationApi;