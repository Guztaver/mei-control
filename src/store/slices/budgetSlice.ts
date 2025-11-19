import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Budget, FinancialGoal, BudgetAlert, BudgetCategory } from '@/types/budget';

interface BudgetState {
  budgets: Budget[];
  goals: FinancialGoal[];
  alerts: BudgetAlert[];
  categories: BudgetCategory[];
  selectedBudget: Budget | null;
  selectedGoal: FinancialGoal | null;
  isLoading: boolean;
  error: string | null;
  filters: {
    period: string;
    category: string;
    isActive: boolean;
  };
}

const initialState: BudgetState = {
  budgets: [],
  goals: [],
  alerts: [],
  categories: [],
  selectedBudget: null,
  selectedGoal: null,
  isLoading: false,
  error: null,
  filters: {
    period: 'monthly',
    category: '',
    isActive: true,
  },
};

const budgetSlice = createSlice({
  name: 'budget',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setBudgets: (state, action: PayloadAction<Budget[]>) => {
      state.budgets = action.payload;
    },
    addBudget: (state, action: PayloadAction<Budget>) => {
      state.budgets.push(action.payload);
    },
    updateBudget: (state, action: PayloadAction<Budget>) => {
      const index = state.budgets.findIndex(b => b.id === action.payload.id);
      if (index !== -1) {
        state.budgets[index] = action.payload;
      }
    },
    removeBudget: (state, action: PayloadAction<string>) => {
      state.budgets = state.budgets.filter(b => b.id !== action.payload);
    },
    setSelectedBudget: (state, action: PayloadAction<Budget | null>) => {
      state.selectedBudget = action.payload;
    },
    setGoals: (state, action: PayloadAction<FinancialGoal[]>) => {
      state.goals = action.payload;
    },
    addGoal: (state, action: PayloadAction<FinancialGoal>) => {
      state.goals.push(action.payload);
    },
    updateGoal: (state, action: PayloadAction<FinancialGoal>) => {
      const index = state.goals.findIndex(g => g.id === action.payload.id);
      if (index !== -1) {
        state.goals[index] = action.payload;
      }
    },
    removeGoal: (state, action: PayloadAction<string>) => {
      state.goals = state.goals.filter(g => g.id !== action.payload);
    },
    setSelectedGoal: (state, action: PayloadAction<FinancialGoal | null>) => {
      state.selectedGoal = action.payload;
    },
    setAlerts: (state, action: PayloadAction<BudgetAlert[]>) => {
      state.alerts = action.payload;
    },
    addAlert: (state, action: PayloadAction<BudgetAlert>) => {
      state.alerts.unshift(action.payload);
    },
    markAlertAsRead: (state, action: PayloadAction<string>) => {
      const alert = state.alerts.find(a => a.id === action.payload);
      if (alert) {
        alert.isRead = true;
      }
    },
    clearAlerts: (state) => {
      state.alerts = [];
    },
    setCategories: (state, action: PayloadAction<BudgetCategory[]>) => {
      state.categories = action.payload;
    },
    setFilters: (state, action: PayloadAction<Partial<BudgetState['filters']>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearError: (state) => {
      state.error = null;
    },
    // Budget progress updates
    updateBudgetProgress: (state, action: PayloadAction<{ budgetId: string; spentAmount: number }>) => {
      const budget = state.budgets.find(b => b.id === action.payload.budgetId);
      if (budget) {
        budget.spentAmount = action.payload.spentAmount;
      }
    },
    // Goal progress updates
    updateGoalProgress: (state, action: PayloadAction<{ goalId: string; currentAmount: number }>) => {
      const goal = state.goals.find(g => g.id === action.payload.goalId);
      if (goal) {
        goal.currentAmount = action.payload.currentAmount;
      }
    },
  },
});

export const {
  setLoading,
  setError,
  setBudgets,
  addBudget,
  updateBudget,
  removeBudget,
  setSelectedBudget,
  setGoals,
  addGoal,
  updateGoal,
  removeGoal,
  setSelectedGoal,
  setAlerts,
  addAlert,
  markAlertAsRead,
  clearAlerts,
  setCategories,
  setFilters,
  clearError,
  updateBudgetProgress,
  updateGoalProgress,
} = budgetSlice.actions;

export default budgetSlice.reducer;