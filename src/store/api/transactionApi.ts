import { apiSlice } from './apiSlice';
import { Transaction, TransactionFormData, TransactionSummary } from '@/types/transaction';
import LocalDataService from '@/services/localDataService';

const localDataService = LocalDataService.getInstance();

export const transactionApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getTransactions: builder.query<Transaction[], {
      type?: 'income' | 'expense';
      category?: string;
      paymentMethod?: string;
      startDate?: string;
      endDate?: string;
      minAmount?: number;
      maxAmount?: number;
    }>({
      queryFn: async (params) => {
        try {
          const transactions = await localDataService.getTransactions(params);
          return { data: transactions };
        } catch (error) {
          return {
            error: {
              status: 500,
              data: { message: 'Failed to get transactions' }
            }
          };
        }
      },
      providesTags: ['Transaction'],
      keepUnusedDataFor: 300, // 5 minutes cache
    }),
    getTransaction: builder.query<Transaction, string>({
      queryFn: async (id) => {
        try {
          const transaction = await localDataService.getTransaction(id);
          if (!transaction) {
            return {
              error: {
                status: 404,
                data: { message: 'Transaction not found' }
              }
            };
          }
          return { data: transaction };
        } catch (error) {
          return {
            error: {
              status: 500,
              data: { message: 'Failed to get transaction' }
            }
          };
        }
      },
      providesTags: (result, error, id) => [{ type: 'Transaction', id }],
    }),
    createTransaction: builder.mutation<Transaction, TransactionFormData>({
      queryFn: async (data) => {
        try {
          const transaction = await localDataService.createTransaction(data);
          return { data: transaction };
        } catch (error) {
          return {
            error: {
              status: 400,
              data: { message: 'Failed to create transaction' }
            }
          };
        }
      },
      invalidatesTags: ['Transaction'],
    }),
    updateTransaction: builder.mutation<Transaction, { id: string; data: Partial<TransactionFormData> }>({
      queryFn: async ({ id, data }) => {
        try {
          const transaction = await localDataService.updateTransaction(id, data);
          return { data: transaction };
        } catch (error: any) {
          return {
            error: {
              status: error.message.includes('not found') ? 404 : 400,
              data: { message: 'Failed to update transaction' }
            }
          };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Transaction', id }],
    }),
    deleteTransaction: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await localDataService.deleteTransaction(id);
          return { data: undefined };
        } catch (error) {
          return {
            error: {
              status: 500,
              data: { message: 'Failed to delete transaction' }
            }
          };
        }
      },
      invalidatesTags: ['Transaction'],
    }),
    getTransactionSummary: builder.query<TransactionSummary, {
      startDate?: string;
      endDate?: string;
    }>({
      queryFn: async (params) => {
        try {
          const summary = await localDataService.getTransactionSummary(params);
          return { data: summary };
        } catch (error) {
          return {
            error: {
              status: 500,
              data: { message: 'Failed to get transaction summary' }
            }
          };
        }
      },
      providesTags: ['Transaction'],
    }),
  }),
});

export const {
  useGetTransactionsQuery,
  useGetTransactionQuery,
  useCreateTransactionMutation,
  useUpdateTransactionMutation,
  useDeleteTransactionMutation,
  useGetTransactionSummaryQuery,
} = transactionApi;