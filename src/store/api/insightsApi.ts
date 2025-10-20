import { apiSlice } from './apiSlice';
import { AIInsight, FinancialMetrics, ExpenseCategory } from '@/types/insights';

export const insightsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getInsights: builder.query<AIInsight[], { 
      type?: string; 
      isRead?: boolean; 
    }>({
      query: (params) => ({
        url: '/insights',
        params,
      }),
      providesTags: ['Insight'],
    }),
    getInsight: builder.query<AIInsight, string>({
      query: (id) => `/insights/${id}`,
      providesTags: (result, error, id) => [{ type: 'Insight', id }],
    }),
    markInsightAsRead: builder.mutation<AIInsight, string>({
      query: (id) => ({
        url: `/insights/${id}/read`,
        method: 'PUT',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'Insight', id }],
    }),
    deleteInsight: builder.mutation<void, string>({
      query: (id) => ({
        url: `/insights/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Insight'],
    }),
    getFinancialMetrics: builder.query<FinancialMetrics, { period?: string }>({
      query: (params) => ({
        url: '/insights/metrics/financial',
        params,
      }),
      providesTags: ['Insight'],
    }),
    getExpenseCategories: builder.query<ExpenseCategory[], { period?: string }>({
      query: (params) => ({
        url: '/insights/categories/expense',
        params,
      }),
      providesTags: ['Insight'],
    }),
  }),
});

export const {
  useGetInsightsQuery,
  useGetInsightQuery,
  useMarkInsightAsReadMutation,
  useDeleteInsightMutation,
  useGetFinancialMetricsQuery,
  useGetExpenseCategoriesQuery,
} = insightsApi;