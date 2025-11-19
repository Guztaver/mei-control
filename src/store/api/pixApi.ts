import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { 
  PixKey, 
  PixTransaction, 
  PixQRCode, 
  PixLimit, 
  PixSettings, 
  PixStats 
} from '@/types/pix';

export const pixApi = createApi({
  reducerPath: 'pixApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/pix',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as any).auth.token;
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['PixKey', 'PixTransaction', 'PixQRCode', 'PixSettings'],
  endpoints: (builder) => ({
    // PIX Keys
    getPixKeys: builder.query<PixKey[], void>({
      query: () => '/keys',
      providesTags: ['PixKey'],
    }),

    addPixKey: builder.mutation<PixKey, Omit<PixKey, 'id' | 'createdAt' | 'updatedAt'>>({
      query: (keyData) => ({
        url: '/keys',
        method: 'POST',
        body: keyData,
      }),
      invalidatesTags: ['PixKey'],
    }),

    updatePixKey: builder.mutation<PixKey, { id: string; keyData: Partial<PixKey> }>({
      query: ({ id, keyData }) => ({
        url: `/keys/${id}`,
        method: 'PUT',
        body: keyData,
      }),
      invalidatesTags: ['PixKey'],
    }),

    deletePixKey: builder.mutation<void, string>({
      query: (id) => ({
        url: `/keys/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['PixKey'],
    }),

    // PIX Transactions
    getPixTransactions: builder.query<PixTransaction[], {
      limit?: number;
      offset?: number;
      status?: string;
      type?: string;
      startDate?: string;
      endDate?: string;
    }>({
      query: ({ limit = 50, offset = 0, status, type, startDate, endDate }) => ({
        url: '/transactions',
        params: { limit, offset, status, type, startDate, endDate },
      }),
      providesTags: ['PixTransaction'],
    }),

    getPixTransaction: builder.query<PixTransaction, string>({
      query: (id) => `/transactions/${id}`,
      providesTags: (result, error, id) => [{ type: 'PixTransaction', id }],
    }),

    createPixTransaction: builder.mutation<PixTransaction, {
      amount: number;
      description?: string;
      recipientName: string;
      recipientBank: string;
      type: 'sent' | 'received';
      pixKeyId?: string;
      scheduledFor?: string;
    }>({
      query: (transactionData) => ({
        url: '/transactions',
        method: 'POST',
        body: transactionData,
      }),
      invalidatesTags: ['PixTransaction'],
    }),

    updatePixTransactionStatus: builder.mutation<PixTransaction, {
      id: string;
      status: string;
    }>({
      query: ({ id, status }) => ({
        url: `/transactions/${id}/status`,
        method: 'PUT',
        body: { status },
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'PixTransaction', id }],
    }),

    // PIX QR Codes
    getPixQRCodes: builder.query<PixQRCode[], void>({
      query: () => '/qrcodes',
      providesTags: ['PixQRCode'],
    }),

    createPixQRCode: builder.mutation<PixQRCode, {
      amount: number;
      description?: string;
      pixKeyId: string;
      merchantName: string;
      merchantCity: string;
      expiresHours?: number;
    }>({
      query: (qrData) => ({
        url: '/qrcodes',
        method: 'POST',
        body: qrData,
      }),
      invalidatesTags: ['PixQRCode'],
    }),

    markQRCodeAsUsed: builder.mutation<void, string>({
      query: (id) => ({
        url: `/qrcodes/${id}/use`,
        method: 'PUT',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'PixQRCode', id }],
    }),

    // PIX Settings
    getPixSettings: builder.query<PixSettings, void>({
      query: () => '/settings',
      providesTags: ['PixSettings'],
    }),

    updatePixSettings: builder.mutation<PixSettings, Partial<PixSettings>>({
      query: (settingsData) => ({
        url: '/settings',
        method: 'PUT',
        body: settingsData,
      }),
      invalidatesTags: ['PixSettings'],
    }),

    // PIX Limits and Statistics
    getPixLimits: builder.query<PixLimit, void>({
      query: () => '/limits',
      providesTags: ['PixSettings'],
    }),

    getPixStats: builder.query<PixStats, void>({
      query: () => '/stats',
      providesTags: ['PixTransaction'],
    }),
  }),
});

// Export hooks
export const {
  useGetPixKeysQuery,
  useAddPixKeyMutation,
  useUpdatePixKeyMutation,
  useDeletePixKeyMutation,
  useGetPixTransactionsQuery,
  useGetPixTransactionQuery,
  useCreatePixTransactionMutation,
  useUpdatePixTransactionStatusMutation,
  useGetPixQRCodesQuery,
  useCreatePixQRCodeMutation,
  useMarkQRCodeAsUsedMutation,
  useGetPixSettingsQuery,
  useUpdatePixSettingsMutation,
  useGetPixLimitsQuery,
  useGetPixStatsQuery,
} = pixApi;