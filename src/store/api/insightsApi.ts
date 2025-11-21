import { apiSlice } from './apiSlice';
import { AIInsight, FinancialMetrics, ExpenseCategory, InsightData } from '@/types/insights';
import LocalDataService from '@/services/localDataService';
import AIInsightsService from '@/services/aiInsightsService';

const localDataService = LocalDataService.getInstance();
const aiInsightsService = AIInsightsService.getInstance();

export const insightsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getInsights: builder.query<InsightData, {
      period?: 'month' | 'quarter' | 'year';
    }>({
      queryFn: async (params) => {
        try {
          const [transactions, pixTransactions, nfes] = await Promise.all([
            localDataService.getTransactions(),
            localDataService.getPixTransactions(),
            localDataService.getNFEs(),
          ]);

          // Filter data based on period if needed (currently AI service handles some filtering, but we might need to pass period)
          // For now, we pass all data and let the service handle generation
          const dashboardData = await aiInsightsService.generateDashboardData(
            transactions,
            pixTransactions,
            nfes
          );

          return { data: dashboardData };
        } catch (error) {
          return {
            error: {
              status: 500,
              data: { message: 'Failed to generate insights' }
            }
          };
        }
      },
      providesTags: ['Insight', 'Transaction', 'PixTransaction', 'NFE'],
    }),
    getInsight: builder.query<AIInsight, string>({
      queryFn: async (id) => {
        try {
          const insights = await localDataService.getAIInsights();
          const insight = insights.find(i => i.id === id);
          if (!insight) {
            return { error: { status: 404, data: { message: 'Insight not found' } } };
          }
          return { data: insight as AIInsight };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to get insight' } } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'Insight', id }],
    }),
    markInsightAsRead: builder.mutation<AIInsight, string>({
      queryFn: async (id) => {
        try {
          const insight = await localDataService.markInsightAsRead(id);
          return { data: insight as AIInsight };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to mark insight as read' } } };
        }
      },
      invalidatesTags: (result, error, id) => [{ type: 'Insight', id }],
    }),
    deleteInsight: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await localDataService.deleteInsight(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to delete insight' } } };
        }
      },
      invalidatesTags: ['Insight'],
    }),
    getFinancialMetrics: builder.query<FinancialMetrics, { period?: string }>({
      queryFn: async (params) => {
        // Placeholder for financial metrics if needed separately, 
        // but currently covered by getInsights dashboard data
        return { error: { status: 501, data: { message: 'Not implemented' } } };
      },
      providesTags: ['Insight'],
    }),
    getExpenseCategories: builder.query<ExpenseCategory[], { period?: string }>({
      queryFn: async (params) => {
        // Placeholder for expense categories if needed separately
        return { error: { status: 501, data: { message: 'Not implemented' } } };
      },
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