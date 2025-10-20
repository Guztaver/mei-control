import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AIInsight, FinancialMetrics, ExpenseCategory } from '@/types/insights';

interface InsightsState {
  insights: AIInsight[];
  metrics: FinancialMetrics | null;
  expenseCategories: ExpenseCategory[];
  isLoading: boolean;
  error: string | null;
}

const initialState: InsightsState = {
  insights: [],
  metrics: null,
  expenseCategories: [],
  isLoading: false,
  error: null,
};

const insightsSlice = createSlice({
  name: 'insights',
  initialState,
  reducers: {
    setInsights: (state, action: PayloadAction<AIInsight[]>) => {
      state.insights = action.payload;
    },
    addInsight: (state, action: PayloadAction<AIInsight>) => {
      state.insights.unshift(action.payload);
    },
    markInsightAsRead: (state, action: PayloadAction<string>) => {
      const insight = state.insights.find(i => i.id === action.payload);
      if (insight) {
        insight.isRead = true;
      }
    },
    deleteInsight: (state, action: PayloadAction<string>) => {
      state.insights = state.insights.filter(i => i.id !== action.payload);
    },
    setMetrics: (state, action: PayloadAction<FinancialMetrics>) => {
      state.metrics = action.payload;
    },
    setExpenseCategories: (state, action: PayloadAction<ExpenseCategory[]>) => {
      state.expenseCategories = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const {
  setInsights,
  addInsight,
  markInsightAsRead,
  deleteInsight,
  setMetrics,
  setExpenseCategories,
  setLoading,
  setError,
} = insightsSlice.actions;

export const insightsSliceReducer = insightsSlice.reducer;