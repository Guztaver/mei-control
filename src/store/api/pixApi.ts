import { apiSlice } from './apiSlice';
import {
  PixKey,
  PixTransaction,
  PixQRCode,
  PixLimit,
  PixSettings,
  PixStats
} from '@/types/pix';
import LocalDataService from '@/services/localDataService';

const localDataService = LocalDataService.getInstance();

export const pixApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // PIX Keys
    getPixKeys: builder.query<PixKey[], void>({
      queryFn: async () => {
        try {
          const keys = await localDataService.getPixKeys();
          return { data: keys };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch PIX keys' } } };
        }
      },
      providesTags: ['PixKey'],
    }),

    addPixKey: builder.mutation<PixKey, Omit<PixKey, 'id' | 'createdAt' | 'updatedAt'>>({
      queryFn: async (keyData) => {
        try {
          const key = await localDataService.createPixKey(keyData);
          return { data: key };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to add PIX key' } } };
        }
      },
      invalidatesTags: ['PixKey'],
    }),

    updatePixKey: builder.mutation<PixKey, { id: string; keyData: Partial<PixKey> }>({
      queryFn: async ({ id, keyData }) => {
        try {
          const key = await localDataService.updatePixKey(id, keyData);
          return { data: key };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to update PIX key' } } };
        }
      },
      invalidatesTags: ['PixKey'],
    }),

    deletePixKey: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await localDataService.deletePixKey(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to delete PIX key' } } };
        }
      },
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
      queryFn: async (params) => {
        try {
          // Mock filtering in LocalDataService or just return all
          const transactions = await localDataService.getPixTransactions();
          return { data: transactions };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch PIX transactions' } } };
        }
      },
      providesTags: ['PixTransaction'],
    }),

    getPixTransaction: builder.query<PixTransaction, string>({
      queryFn: async (id) => {
        try {
          const transaction = await localDataService.getPixTransaction(id);
          if (!transaction) return { error: { status: 404, data: { message: 'Transaction not found' } } };
          return { data: transaction };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch transaction' } } };
        }
      },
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
      queryFn: async (transactionData) => {
        try {
          const transaction = await localDataService.createPixTransaction(transactionData);
          return { data: transaction };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to create PIX transaction' } } };
        }
      },
      invalidatesTags: ['PixTransaction'],
    }),

    updatePixTransactionStatus: builder.mutation<PixTransaction, {
      id: string;
      status: string;
    }>({
      queryFn: async ({ id, status }) => {
        try {
          const transaction = await localDataService.updatePixTransactionStatus(id, status);
          return { data: transaction };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to update status' } } };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'PixTransaction', id }],
    }),

    // PIX QR Codes
    getPixQRCodes: builder.query<PixQRCode[], void>({
      queryFn: async () => {
        try {
          const qrCodes = await localDataService.getPixQRCodes();
          return { data: qrCodes };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch QR codes' } } };
        }
      },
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
      queryFn: async (qrData) => {
        try {
          const qrCode = await localDataService.createPixQRCode(qrData);
          return { data: qrCode };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to create QR code' } } };
        }
      },
      invalidatesTags: ['PixQRCode'],
    }),

    markQRCodeAsUsed: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await localDataService.markQRCodeAsUsed(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to mark QR code as used' } } };
        }
      },
      invalidatesTags: (result, error, id) => [{ type: 'PixQRCode', id }],
    }),

    // PIX Settings
    getPixSettings: builder.query<PixSettings, void>({
      queryFn: async () => {
        try {
          const settings = await localDataService.getPixSettings();
          return { data: settings };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch settings' } } };
        }
      },
      providesTags: ['PixSettings'],
    }),

    updatePixSettings: builder.mutation<PixSettings, Partial<PixSettings>>({
      queryFn: async (settingsData) => {
        try {
          const settings = await localDataService.updatePixSettings(settingsData);
          return { data: settings };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to update settings' } } };
        }
      },
      invalidatesTags: ['PixSettings'],
    }),

    // PIX Limits and Statistics
    getPixLimits: builder.query<PixLimit, void>({
      queryFn: async () => {
        try {
          const limits = await localDataService.getPixLimits();
          return { data: limits };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch limits' } } };
        }
      },
      providesTags: ['PixSettings'],
    }),

    getPixStats: builder.query<PixStats, void>({
      queryFn: async () => {
        try {
          const stats = await localDataService.getPixStats();
          return { data: stats };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch stats' } } };
        }
      },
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