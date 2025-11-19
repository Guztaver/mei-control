import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import { 
  Budget, 
  BudgetAnalytics, 
  FinancialGoal, 
  BudgetAlert, 
  CreateBudgetData, 
  CreateGoalData, 
  BudgetProgress,
  BudgetCategory
} from '@/types/budget';

export const budgetApi = createApi({
  reducerPath: 'budgetApi',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['Budget', 'Goal', 'BudgetAlert', 'BudgetAnalytics'],
  endpoints: (builder) => ({
    // Budget endpoints
    getBudgets: builder.query<Budget[], { period?: string; isActive?: boolean }>({
      query: ({ period, isActive }) => ({
        url: 'budgets',
        params: { period, isActive },
      }),
      providesTags: ['Budget'],
    }),

    getBudget: builder.query<Budget, string>({
      query: (id) => ({
        url: `budgets/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: 'Budget', id }],
    }),

    createBudget: builder.mutation<Budget, CreateBudgetData>({
      query: (budgetData) => ({
        url: 'budgets',
        method: 'POST',
        body: budgetData,
      }),
      invalidatesTags: ['Budget', 'BudgetAnalytics'],
    }),

    updateBudget: builder.mutation<Budget, { id: string; data: Partial<CreateBudgetData> }>({
      query: ({ id, data }) => ({
        url: `budgets/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Budget', id }, 'BudgetAnalytics'],
    }),

    deleteBudget: builder.mutation<void, string>({
      query: (id) => ({
        url: `budgets/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Budget', 'BudgetAnalytics'],
    }),

    getBudgetProgress: builder.query<BudgetProgress[], string>({
      query: (budgetId) => ({
        url: `budgets/${budgetId}/progress`,
      }),
      providesTags: (result, error, budgetId) => [{ type: 'Budget', id: budgetId }],
    }),

    // Financial Goals endpoints
    getGoals: builder.query<FinancialGoal[], { category?: string; isActive?: boolean }>({
      query: ({ category, isActive }) => ({
        url: 'goals',
        params: { category, isActive },
      }),
      providesTags: ['Goal'],
    }),

    getGoal: builder.query<FinancialGoal, string>({
      query: (id) => ({
        url: `goals/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: 'Goal', id }],
    }),

    createGoal: builder.mutation<FinancialGoal, CreateGoalData>({
      query: (goalData) => ({
        url: 'goals',
        method: 'POST',
        body: goalData,
      }),
      invalidatesTags: ['Goal'],
    }),

    updateGoal: builder.mutation<FinancialGoal, { id: string; data: Partial<CreateGoalData> }>({
      query: ({ id, data }) => ({
        url: `goals/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Goal', id }],
    }),

    deleteGoal: builder.mutation<void, string>({
      query: (id) => ({
        url: `goals/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Goal'],
    }),

    updateGoalProgress: builder.mutation<FinancialGoal, { id: string; amount: number }>({
      query: ({ id, amount }) => ({
        url: `goals/${id}/progress`,
        method: 'POST',
        body: { amount },
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Goal', id }],
    }),

    // Budget Analytics endpoints
    getBudgetAnalytics: builder.query<BudgetAnalytics, { period?: string }>({
      query: ({ period }) => ({
        url: 'budgets/analytics',
        params: { period },
      }),
      providesTags: ['BudgetAnalytics'],
    }),

    getBudgetAlerts: builder.query<BudgetAlert[], { isRead?: boolean }>({
      query: ({ isRead }) => ({
        url: 'budgets/alerts',
        params: { isRead },
      }),
      providesTags: ['BudgetAlert'],
    }),

    markAlertAsRead: builder.mutation<void, string>({
      query: (alertId) => ({
        url: `budgets/alerts/${alertId}/read`,
        method: 'POST',
      }),
      invalidatesTags: ['BudgetAlert'],
    }),

    // Budget Categories
    getBudgetCategories: builder.query<BudgetCategory[], { period?: string }>({
      query: ({ period }) => ({
        url: 'budgets/categories',
        params: { period },
      }),
      providesTags: ['BudgetAnalytics'],
    }),
  }),
});

export const {
  useGetBudgetsQuery,
  useGetBudgetQuery,
  useCreateBudgetMutation,
  useUpdateBudgetMutation,
  useDeleteBudgetMutation,
  useGetBudgetProgressQuery,
  useGetGoalsQuery,
  useGetGoalQuery,
  useCreateGoalMutation,
  useUpdateGoalMutation,
  useDeleteGoalMutation,
  useUpdateGoalProgressMutation,
  useGetBudgetAnalyticsQuery,
  useGetBudgetAlertsQuery,
  useMarkAlertAsReadMutation,
  useGetBudgetCategoriesQuery,
} = budgetApi;