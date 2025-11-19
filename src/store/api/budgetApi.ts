import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import LocalDataService from '@/services/localDataService';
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
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().getBudgets();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Budget'],
    }),

    getBudget: builder.query<Budget, string>({
      queryFn: async (id) => {
        try {
          const data = await LocalDataService.getInstance().getBudget(id);
          return { data: data! };
        } catch (error) {
          return { error: { status: 404, statusText: 'Not Found', data: error } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'Budget', id }],
    }),

    createBudget: builder.mutation<Budget, CreateBudgetData>({
      queryFn: async (budgetData) => {
        try {
          const data = await LocalDataService.getInstance().createBudget(budgetData);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Budget', 'BudgetAnalytics'],
    }),

    updateBudget: builder.mutation<Budget, { id: string; data: Partial<CreateBudgetData> }>({
      queryFn: async ({ id, data }) => {
        try {
          const result = await LocalDataService.getInstance().updateBudget(id, data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Budget', id }, 'BudgetAnalytics'],
    }),

    deleteBudget: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await LocalDataService.getInstance().deleteBudget(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Budget', 'BudgetAnalytics'],
    }),

    getBudgetProgress: builder.query<BudgetProgress[], string>({
      queryFn: async (budgetId) => {
        try {
          const data = await LocalDataService.getInstance().getBudgetProgress(budgetId);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: (result, error, budgetId) => [{ type: 'Budget', id: budgetId }],
    }),

    // Financial Goals endpoints
    getGoals: builder.query<FinancialGoal[], { category?: string; isActive?: boolean }>({
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().getGoals();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Goal'],
    }),

    getGoal: builder.query<FinancialGoal, string>({
      queryFn: async (id) => {
        try {
          const data = await LocalDataService.getInstance().getGoal(id);
          return { data: data! };
        } catch (error) {
          return { error: { status: 404, statusText: 'Not Found', data: error } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'Goal', id }],
    }),

    createGoal: builder.mutation<FinancialGoal, CreateGoalData>({
      queryFn: async (goalData) => {
        try {
          const data = await LocalDataService.getInstance().createGoal(goalData);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Goal'],
    }),

    updateGoal: builder.mutation<FinancialGoal, { id: string; data: Partial<CreateGoalData> }>({
      queryFn: async ({ id, data }) => {
        try {
          const result = await LocalDataService.getInstance().updateGoal(id, data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Goal', id }],
    }),

    deleteGoal: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await LocalDataService.getInstance().deleteGoal(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Goal'],
    }),

    updateGoalProgress: builder.mutation<FinancialGoal, { id: string; amount: number }>({
      queryFn: async ({ id, amount }) => {
        try {
          const result = await LocalDataService.getInstance().updateGoalProgress(id, amount);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Goal', id }],
    }),

    // Budget Analytics endpoints
    getBudgetAnalytics: builder.query<BudgetAnalytics, { period?: string }>({
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().getBudgetAnalytics();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['BudgetAnalytics'],
    }),

    getBudgetAlerts: builder.query<BudgetAlert[], { isRead?: boolean }>({
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().getBudgetAlerts();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['BudgetAlert'],
    }),

    markAlertAsRead: builder.mutation<void, string>({
      queryFn: async (alertId) => {
        try {
          await LocalDataService.getInstance().markAlertAsRead(alertId);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['BudgetAlert'],
    }),

    // Budget Categories
    getBudgetCategories: builder.query<BudgetCategory[], { period?: string }>({
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().getBudgetCategories();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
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