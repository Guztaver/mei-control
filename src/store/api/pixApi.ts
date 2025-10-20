import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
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
  baseQuery: fakeBaseQuery(),
  tagTypes: ['PixKey', 'PixTransaction', 'PixQRCode', 'PixSettings'],
  endpoints: (builder) => ({
    // PIX Keys
    getPixKeys: builder.query<PixKey[], void>({
      queryFn: async () => {
        try {
          // Simulate API call
          const mockKeys: PixKey[] = [
            {
              id: '1',
              type: 'cpf',
              value: '123.456.789-00',
              isDefault: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ];
          return { data: mockKeys };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      providesTags: ['PixKey'],
    }),

    addPixKey: builder.mutation<PixKey, Omit<PixKey, 'id' | 'createdAt' | 'updatedAt'>>({
      queryFn: async (keyData) => {
        try {
          const newKey: PixKey = {
            ...keyData,
            id: Date.now().toString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          return { data: newKey };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['PixKey'],
    }),

    deletePixKey: builder.mutation<void, string>({
      queryFn: async (keyId) => {
        try {
          // Simulate API call
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['PixKey'],
    }),

    // PIX Transactions
    getPixTransactions: builder.query<PixTransaction[], { page?: number; limit?: number; status?: string }>({
      queryFn: async ({ page = 1, limit = 20, status }) => {
        try {
          // Simulate API call with mock data
          const mockTransactions: PixTransaction[] = [
            {
              id: '1',
              amount: 150.00,
              description: 'Pagamento de serviço',
              pixKey: {
                id: '1',
                type: 'cpf',
                value: '123.456.789-00',
                isDefault: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
              recipientName: 'João Silva',
              recipientBank: 'Banco do Brasil',
              endToEndId: 'E123456789012345678901234567890123',
              transactionId: 'TX123456789',
              status: 'completed',
              createdAt: new Date().toISOString(),
              completedAt: new Date().toISOString(),
              fee: 0.00,
            },
          ];
          return { data: mockTransactions };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      providesTags: ['PixTransaction'],
    }),

    sendPix: builder.mutation<PixTransaction, {
      amount: number;
      pixKey: string;
      description?: string;
      recipientName: string;
      recipientBank: string;
    }>({
      queryFn: async (transactionData) => {
        try {
          const newTransaction: PixTransaction = {
            id: Date.now().toString(),
            amount: transactionData.amount,
            description: transactionData.description,
            pixKey: {
              id: '1',
              type: 'cpf',
              value: transactionData.pixKey,
              isDefault: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            recipientName: transactionData.recipientName,
            recipientBank: transactionData.recipientBank,
            endToEndId: `E${Date.now()}123456789012345678901234`,
            transactionId: `TX${Date.now()}`,
            status: 'pending',
            createdAt: new Date().toISOString(),
            fee: 0.00,
          };
          return { data: newTransaction };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['PixTransaction'],
    }),

    // PIX QR Codes
    generatePixQRCode: builder.mutation<PixQRCode, {
      amount: number;
      description?: string;
      pixKeyId: string;
      merchantName: string;
      merchantCity: string;
      expiresAt?: string;
    }>({
      queryFn: async (qrData) => {
        try {
          const newQRCode: PixQRCode = {
            id: Date.now().toString(),
            amount: qrData.amount,
            description: qrData.description,
            pixKey: {
              id: qrData.pixKeyId,
              type: 'cpf',
              value: '123.456.789-00',
              isDefault: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            merchantName: qrData.merchantName,
            merchantCity: qrData.merchantCity,
            txid: `TX${Date.now()}`,
            qrCodeData: `pix_data_${Date.now()}`,
            qrCodeImage: 'base64_qr_image',
            expiresAt: qrData.expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            isUsed: false,
            createdAt: new Date().toISOString(),
          };
          return { data: newQRCode };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['PixQRCode'],
    }),

    getPixQRCodes: builder.query<PixQRCode[], void>({
      queryFn: async () => {
        try {
          const mockQRCodes: PixQRCode[] = [];
          return { data: mockQRCodes };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      providesTags: ['PixQRCode'],
    }),

    // PIX Limits
    getPixLimits: builder.query<PixLimit, void>({
      queryFn: async () => {
        try {
          const mockLimits: PixLimit = {
            dailyLimit: 5000.00,
            monthlyLimit: 50000.00,
            dailyUsed: 1250.00,
            monthlyUsed: 15000.00,
            remainingDaily: 3750.00,
            remainingMonthly: 35000.00,
          };
          return { data: mockLimits };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
    }),

    // PIX Settings
    getPixSettings: builder.query<PixSettings, void>({
      queryFn: async () => {
        try {
          const mockSettings: PixSettings = {
            isEnabled: true,
            defaultPixKey: '1',
            autoConfirmPayments: false,
            generateQrCodes: true,
            dailyLimit: 5000.00,
            monthlyLimit: 50000.00,
            notificationEnabled: true,
          };
          return { data: mockSettings };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      providesTags: ['PixSettings'],
    }),

    updatePixSettings: builder.mutation<PixSettings, Partial<PixSettings>>({
      queryFn: async (settings) => {
        try {
          const updatedSettings: PixSettings = {
            isEnabled: true,
            defaultPixKey: '1',
            autoConfirmPayments: false,
            generateQrCodes: true,
            dailyLimit: 5000.00,
            monthlyLimit: 50000.00,
            notificationEnabled: true,
            ...settings,
          };
          return { data: updatedSettings };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['PixSettings'],
    }),

    // PIX Statistics
    getPixStats: builder.query<PixStats, { period?: 'month' | 'quarter' | 'year' }>({
      queryFn: async ({ period = 'month' }) => {
        try {
          const mockStats: PixStats = {
            totalReceived: 5000.00,
            totalSent: 3250.00,
            totalTransactions: 45,
            averageTransaction: 183.33,
            mostUsedKey: {
              id: '1',
              type: 'cpf',
              value: '123.456.789-00',
              isDefault: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            transactionsByMonth: [
              {
                month: '2024-01',
                received: 2000.00,
                sent: 1500.00,
                count: 20,
              },
              {
                month: '2024-02',
                received: 3000.00,
                sent: 1750.00,
                count: 25,
              },
            ],
          };
          return { data: mockStats };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
    }),
  }),
});

export const {
  useGetPixKeysQuery,
  useAddPixKeyMutation,
  useDeletePixKeyMutation,
  useGetPixTransactionsQuery,
  useSendPixMutation,
  useGeneratePixQRCodeMutation,
  useGetPixQRCodesQuery,
  useGetPixLimitsQuery,
  useGetPixSettingsQuery,
  useUpdatePixSettingsMutation,
  useGetPixStatsQuery,
} = pixApi;