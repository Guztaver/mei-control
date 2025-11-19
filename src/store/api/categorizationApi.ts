import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import LocalDataService from '@/services/localDataService';

export interface TransactionCategory {
  id: string;
  name: string;
  description?: string;
  color: string;
  icon: string;
  type: 'income' | 'expense' | 'both';
  parentId?: string;
  isActive: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
  children?: TransactionCategory[];
}

export interface TransactionRule {
  id: string;
  name: string;
  description?: string;
  conditions: RuleCondition[];
  categoryId: string;
  isActive: boolean;
  priority: number;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface RuleCondition {
  field: 'description' | 'amount' | 'date' | 'type';
  operator: 'contains' | 'equals' | 'startsWith' | 'endsWith' | 'greaterThan' | 'lessThan' | 'between';
  value: string | number | [number, number];
}

export interface CategorizationResult {
  transactionId: string;
  categoryId: string;
  confidence: number;
  ruleId?: string;
  isAutoCategorized: boolean;
}

export interface CategoryAnalytics {
  categoryId: string;
  categoryName: string;
  totalAmount: number;
  transactionCount: number;
  averageAmount: number;
  percentageOfTotal: number;
  monthlyTrend: number;
  parentCategory?: string;
}

export const categorizationApi = createApi({
  reducerPath: 'categorizationApi',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['Category', 'Rule', 'Analytics'],
  endpoints: (builder) => ({
    // Categories
    getCategories: builder.query<TransactionCategory[], {
      type?: 'income' | 'expense' | 'both';
      isActive?: boolean;
      includeChildren?: boolean;
    }>({
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().getCategories();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Category'],
    }),

    getCategory: builder.query<TransactionCategory, string>({
      queryFn: async (id) => {
        try {
          const data = await LocalDataService.getInstance().getCategory(id);
          return { data: data! };
        } catch (error) {
          return { error: { status: 404, statusText: 'Not Found', data: error } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'Category', id }],
    }),

    createCategory: builder.mutation<TransactionCategory, {
      name: string;
      description?: string;
      color: string;
      icon: string;
      type: 'income' | 'expense' | 'both';
      parentId?: string;
    }>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().createCategory(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Category'],
    }),

    updateCategory: builder.mutation<TransactionCategory, {
      id: string;
      data: Partial<TransactionCategory>;
    }>({
      queryFn: async ({ id, data }) => {
        try {
          const result = await LocalDataService.getInstance().updateCategory(id, data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Category', id }],
    }),

    deleteCategory: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await LocalDataService.getInstance().deleteCategory(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Category'],
    }),

    // Rules
    getRules: builder.query<TransactionRule[], {
      isActive?: boolean;
      categoryId?: string;
    }>({
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().getRules();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Rule'],
    }),

    getRule: builder.query<TransactionRule, string>({
      queryFn: async (id) => {
        try {
          const data = await LocalDataService.getInstance().getRule(id);
          return { data: data! };
        } catch (error) {
          return { error: { status: 404, statusText: 'Not Found', data: error } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'Rule', id }],
    }),

    createRule: builder.mutation<TransactionRule, {
      name: string;
      description?: string;
      conditions: RuleCondition[];
      categoryId: string;
      priority?: number;
    }>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().createRule(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Rule'],
    }),

    updateRule: builder.mutation<TransactionRule, {
      id: string;
      data: Partial<TransactionRule>;
    }>({
      queryFn: async ({ id, data }) => {
        try {
          const result = await LocalDataService.getInstance().updateRule(id, data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Rule', id }],
    }),

    deleteRule: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await LocalDataService.getInstance().deleteRule(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Rule'],
    }),

    // Auto-categorization
    categorizeTransaction: builder.mutation<CategorizationResult, {
      transactionId: string;
      description: string;
      amount: number;
      type: 'income' | 'expense';
      date: string;
    }>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().categorizeTransaction(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    batchCategorize: builder.mutation<CategorizationResult[], {
      transactionIds: string[];
    }>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().batchCategorize(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    // Analytics
    getCategoryAnalytics: builder.query<CategoryAnalytics[], {
      startDate: string;
      endDate: string;
      type?: 'income' | 'expense';
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getCategoryAnalytics(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Analytics'],
    }),

    getCategoryTrends: builder.query<{
      categoryId: string;
      categoryName: string;
      monthlyData: Array<{
        month: string;
        amount: number;
        count: number;
      }>;
    }[], {
      categoryId?: string;
      startDate: string;
      endDate: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getCategoryTrends(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Analytics'],
    }),

    // Suggestions
    getCategorySuggestions: builder.query<{
      description: string;
      suggestedCategory: TransactionCategory;
      confidence: number;
      matchingRules: string[];
    }[], {
      description: string;
      amount: number;
      type: 'income' | 'expense';
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getCategorySuggestions(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    // Import/Export
    exportCategories: builder.mutation<{
      categories: TransactionCategory[];
      rules: TransactionRule[];
    }, void>({
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().exportCategories();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    importCategories: builder.mutation<{
      categoriesImported: number;
      rulesImported: number;
      errors: string[];
    }, {
      categories: TransactionCategory[];
      rules: TransactionRule[];
    }>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().importCategories(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Category', 'Rule'],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useGetCategoryQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useGetRulesQuery,
  useGetRuleQuery,
  useCreateRuleMutation,
  useUpdateRuleMutation,
  useDeleteRuleMutation,
  useCategorizeTransactionMutation,
  useBatchCategorizeMutation,
  useGetCategoryAnalyticsQuery,
  useGetCategoryTrendsQuery,
  useGetCategorySuggestionsQuery,
  useExportCategoriesMutation,
  useImportCategoriesMutation,
} = categorizationApi;