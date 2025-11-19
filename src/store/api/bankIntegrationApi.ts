import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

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
      query: ({ isActive, institution, connectionStatus }) => ({
        url: 'bank/accounts',
        params: { isActive, institution, connectionStatus },
      }),
      providesTags: ['BankAccount'],
    }),

    getBankAccount: builder.query<BankAccount, string>({
      query: (id) => ({
        url: `bank/accounts/${id}`,
      }),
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
      query: (data) => ({
        url: 'bank/accounts/connect',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['BankAccount'],
    }),

    disconnectBankAccount: builder.mutation<void, {
      accountId: string;
      reason?: string;
    }>({
      query: ({ accountId, reason }) => ({
        url: `bank/accounts/${accountId}/disconnect`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['BankAccount'],
    }),

    updateBankAccount: builder.mutation<BankAccount, {
      id: string;
      data: Partial<BankAccount>;
    }>({
      query: ({ id, data }) => ({
        url: `bank/accounts/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'BankAccount', id }],
    }),

    deleteBankAccount: builder.mutation<void, string>({
      query: (id) => ({
        url: `bank/accounts/${id}`,
        method: 'DELETE',
      }),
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
      query: ({ accountId, startDate, endDate, type, category, isReconciled, limit, offset }) => ({
        url: 'bank/transactions',
        params: { accountId, startDate, endDate, type, category, isReconciled, limit, offset },
      }),
      providesTags: ['BankTransaction'],
    }),

    syncBankTransactions: builder.mutation<BankSync, {
      accountId: string;
      type?: 'full' | 'incremental' | 'manual';
      startDate?: string;
      endDate?: string;
    }>({
      query: ({ accountId, type, startDate, endDate }) => ({
        url: `bank/accounts/${accountId}/sync`,
        method: 'POST',
        body: { type, startDate, endDate },
      }),
      invalidatesTags: ['BankTransaction', 'BankSync'],
    }),

    getSyncHistory: builder.query<BankSync[], {
      accountId?: string;
      status?: string;
      limit?: number;
    }>({
      query: ({ accountId, status, limit }) => ({
        url: 'bank/syncs',
        params: { accountId, status, limit },
      }),
      providesTags: ['BankSync'],
    }),

    cancelSync: builder.mutation<BankSync, string>({
      query: (syncId) => ({
        url: `bank/syncs/${syncId}/cancel`,
        method: 'POST',
      }),
      invalidatesTags: ['BankSync'],
    }),

    // Transaction Management
    reconcileTransaction: builder.mutation<BankTransaction, {
      transactionId: string;
      internalTransactionId?: string;
      category?: string;
      notes?: string;
    }>({
      query: ({ transactionId, internalTransactionId, category, notes }) => ({
        url: `bank/transactions/${transactionId}/reconcile`,
        method: 'POST',
        body: { internalTransactionId, category, notes },
      }),
      invalidatesTags: ['BankTransaction'],
    }),

    unreconcileTransaction: builder.mutation<BankTransaction, string>({
      query: (transactionId) => ({
        url: `bank/transactions/${transactionId}/unreconcile`,
        method: 'POST',
      }),
      invalidatesTags: ['BankTransaction'],
    }),

    categorizeTransaction: builder.mutation<BankTransaction, {
      transactionId: string;
      category: string;
      subcategory?: string;
      tags?: string[];
    }>({
      query: ({ transactionId, category, subcategory, tags }) => ({
        url: `bank/transactions/${transactionId}/categorize`,
        method: 'POST',
        body: { category, subcategory, tags },
      }),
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
      query: (data) => ({
        url: 'bank/transfers',
        method: 'POST',
        body: data,
      }),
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
      query: ({ fromAccountId, toAccountId, status, startDate, endDate, limit }) => ({
        url: 'bank/transfers',
        params: { fromAccountId, toAccountId, status, startDate, endDate, limit },
      }),
      providesTags: ['Transfer'],
    }),

    cancelTransfer: builder.mutation<TransferRequest, {
      transferId: string;
      reason?: string;
    }>({
      query: ({ transferId, reason }) => ({
        url: `bank/transfers/${transferId}/cancel`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['Transfer'],
    }),

    // Analytics
    getBankAnalytics: builder.query<BankAnalytics, {
      accountId: string;
      startDate: string;
      endDate: string;
      includePredictions?: boolean;
    }>({
      query: ({ accountId, startDate, endDate, includePredictions }) => ({
        url: `bank/accounts/${accountId}/analytics`,
        params: { startDate, endDate, includePredictions },
      }),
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
      query: ({ startDate, endDate }) => ({
        url: 'bank/analytics/cross-account',
        params: { startDate, endDate },
      }),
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
      query: ({ country, search }) => ({
        url: 'bank/institutions',
        params: { country, search },
      }),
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
      query: ({ institutionCode, credentials }) => ({
        url: 'bank/test-connection',
        method: 'POST',
        body: { institutionCode, credentials },
      }),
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
      query: ({ transactionIds, category, subcategory, tags }) => ({
        url: 'bank/transactions/batch-categorize',
        method: 'POST',
        body: { transactionIds, category, subcategory, tags },
      }),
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
      query: ({ reconciliations }) => ({
        url: 'bank/transactions/batch-reconcile',
        method: 'POST',
        body: { reconciliations },
      }),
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
      query: ({ accountId, format, data, mapping }) => ({
        url: `bank/accounts/${accountId}/import`,
        method: 'POST',
        body: { format, data, mapping },
      }),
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
      query: ({ accountId, startDate, endDate, format, includeReconciled, includeUnreconciled }) => ({
        url: 'bank/transactions/export',
        method: 'POST',
        body: { accountId, startDate, endDate, format, includeReconciled, includeUnreconciled },
      }),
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