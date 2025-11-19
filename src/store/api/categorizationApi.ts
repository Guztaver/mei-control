import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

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
      query: ({ type, isActive, includeChildren }) => ({
        url: 'categories',
        params: { type, isActive, includeChildren },
      }),
      providesTags: ['Category'],
    }),

    getCategory: builder.query<TransactionCategory, string>({
      query: (id) => ({
        url: `categories/${id}`,
      }),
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
      query: (data) => ({
        url: 'categories',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Category'],
    }),

    updateCategory: builder.mutation<TransactionCategory, {
      id: string;
      data: Partial<TransactionCategory>;
    }>({
      query: ({ id, data }) => ({
        url: `categories/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Category', id }],
    }),

    deleteCategory: builder.mutation<void, string>({
      query: (id) => ({
        url: `categories/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Category'],
    }),

    // Rules
    getRules: builder.query<TransactionRule[], { 
      isActive?: boolean;
      categoryId?: string;
    }>({
      query: ({ isActive, categoryId }) => ({
        url: 'categorization/rules',
        params: { isActive, categoryId },
      }),
      providesTags: ['Rule'],
    }),

    getRule: builder.query<TransactionRule, string>({
      query: (id) => ({
        url: `categorization/rules/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: 'Rule', id }],
    }),

    createRule: builder.mutation<TransactionRule, {
      name: string;
      description?: string;
      conditions: RuleCondition[];
      categoryId: string;
      priority?: number;
    }>({
      query: (data) => ({
        url: 'categorization/rules',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Rule'],
    }),

    updateRule: builder.mutation<TransactionRule, {
      id: string;
      data: Partial<TransactionRule>;
    }>({
      query: ({ id, data }) => ({
        url: `categorization/rules/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Rule', id }],
    }),

    deleteRule: builder.mutation<void, string>({
      query: (id) => ({
        url: `categorization/rules/${id}`,
        method: 'DELETE',
      }),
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
      query: (data) => ({
        url: 'categorization/auto',
        method: 'POST',
        body: data,
      }),
    }),

    batchCategorize: builder.mutation<CategorizationResult[], {
      transactionIds: string[];
    }>({
      query: ({ transactionIds }) => ({
        url: 'categorization/batch',
        method: 'POST',
        body: { transactionIds },
      }),
    }),

    // Analytics
    getCategoryAnalytics: builder.query<CategoryAnalytics[], {
      startDate: string;
      endDate: string;
      type?: 'income' | 'expense';
    }>({
      query: ({ startDate, endDate, type }) => ({
        url: 'categorization/analytics',
        params: { startDate, endDate, type },
      }),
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
      query: ({ categoryId, startDate, endDate }) => ({
        url: 'categorization/trends',
        params: { categoryId, startDate, endDate },
      }),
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
      query: ({ description, amount, type }) => ({
        url: 'categorization/suggestions',
        params: { description, amount, type },
      }),
    }),

    // Import/Export
    exportCategories: builder.mutation<{
      categories: TransactionCategory[];
      rules: TransactionRule[];
    }, void>({
      query: () => ({
        url: 'categorization/export',
        method: 'POST',
      }),
    }),

    importCategories: builder.mutation<{
      categoriesImported: number;
      rulesImported: number;
      errors: string[];
    }, {
      categories: TransactionCategory[];
      rules: TransactionRule[];
    }>({
      query: (data) => ({
        url: 'categorization/import',
        method: 'POST',
        body: data,
      }),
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