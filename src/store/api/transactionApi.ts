import { apiSlice } from './apiSlice';
import { Transaction, TransactionFormData, TransactionSummary } from '@/types/transaction';
import ErrorService from '@/services/errorService';
import OptimizedApiService from '@/services/optimizedApiService';

const errorService = ErrorService.getInstance();
const optimizedApiService = OptimizedApiService.getInstance();

export const transactionApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getTransactions: builder.query<Transaction[], { 
      type?: 'income' | 'expense'; 
      category?: string; 
      startDate?: string; 
      endDate?: string; 
    }>({
      query: (params) => ({
        url: '/transactions',
        params,
      }),
      providesTags: ['Transaction'],
      keepUnusedDataFor: 300, // 5 minutes cache
      transformErrorResponse: (response, meta, arg) => {
        errorService.handleNetworkError(response, {
          endpoint: 'getTransactions',
          params: arg,
        });
        return response;
      },
    }),
    getTransaction: builder.query<Transaction, string>({
      query: (id) => `/transactions/${id}`,
      providesTags: (result, error, id) => [{ type: 'Transaction', id }],
      transformErrorResponse: (response, meta, id) => {
        errorService.handleNetworkError(response, {
          endpoint: 'getTransaction',
          transactionId: id,
        });
        return response;
      },
    }),
    createTransaction: builder.mutation<Transaction, TransactionFormData>({
      query: (data) => ({
        url: '/transactions',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Transaction'],
      transformErrorResponse: (response, meta, arg) => {
        if (response.status === 400) {
          errorService.handleValidationError(
            'Dados da transação inválidos. Verifique os campos e tente novamente.',
            'transaction'
          );
        } else {
          errorService.handleNetworkError(response, {
            endpoint: 'createTransaction',
            data: arg,
          });
        }
        return response;
      },
    }),
    updateTransaction: builder.mutation<Transaction, { id: string; data: Partial<TransactionFormData> }>({
      query: ({ id, data }) => ({
        url: `/transactions/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Transaction', id }],
      transformErrorResponse: (response, meta, { id, data }) => {
        if (response.status === 400) {
          errorService.handleValidationError(
            'Dados da transação inválidos. Verifique os campos e tente novamente.',
            'transaction'
          );
        } else if (response.status === 404) {
          errorService.handleBusinessError(
            'Transação não encontrada.',
            { transactionId: id }
          );
        } else {
          errorService.handleNetworkError(response, {
            endpoint: 'updateTransaction',
            transactionId: id,
            data,
          });
        }
        return response;
      },
    }),
    deleteTransaction: builder.mutation<void, string>({
      query: (id) => ({
        url: `/transactions/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Transaction'],
      transformErrorResponse: (response, meta, id) => {
        if (response.status === 404) {
          errorService.handleBusinessError(
            'Transação não encontrada.',
            { transactionId: id }
          );
        } else {
          errorService.handleNetworkError(response, {
            endpoint: 'deleteTransaction',
            transactionId: id,
          });
        }
        return response;
      },
    }),
    getTransactionSummary: builder.query<TransactionSummary, { 
      startDate?: string; 
      endDate?: string; 
    }>({
      query: (params) => ({
        url: '/transactions/summary/overview',
        params,
      }),
      providesTags: ['Transaction'],
      transformErrorResponse: (response, meta, arg) => {
        errorService.handleNetworkError(response, {
          endpoint: 'getTransactionSummary',
          params: arg,
        });
        return response;
      },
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