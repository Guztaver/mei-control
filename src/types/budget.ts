export interface Budget {
  id: string;
  userId: string;
  name: string;
  description?: string;
  category?: string;
  allocatedAmount: number;
  spentAmount: number;
  period: 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  endDate: string;
  isActive: boolean;
  alertThreshold: number; // percentage (0-100)
  createdAt: string;
  updatedAt: string;
}

export interface BudgetCategory {
  name: string;
  allocatedAmount: number;
  spentAmount: number;
  remainingAmount: number;
  percentageUsed: number;
  status: 'on-track' | 'warning' | 'exceeded';
}

export interface FinancialGoal {
  id: string;
  userId: string;
  name: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  category: 'savings' | 'investment' | 'debt-payment' | 'purchase' | 'other';
  priority: 'low' | 'medium' | 'high';
  isActive: boolean;
  monthlyContribution: number;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetAnalytics {
  totalBudgeted: number;
  totalSpent: number;
  totalRemaining: number;
  savingsRate: number;
  budgetVariance: number;
  categories: BudgetCategory[];
  periodOverviews: Array<{
    period: string;
    budgeted: number;
    spent: number;
    variance: number;
  }>;
}

export interface BudgetAlert {
  id: string;
  budgetId: string;
  type: 'threshold-exceeded' | 'approaching-limit' | 'overspent';
  message: string;
  severity: 'info' | 'warning' | 'error';
  isRead: boolean;
  createdAt: string;
}

export interface CreateBudgetData {
  name: string;
  description?: string;
  category?: string;
  allocatedAmount: number;
  period: 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  endDate: string;
  alertThreshold?: number;
}

export interface CreateGoalData {
  name: string;
  description?: string;
  targetAmount: number;
  targetDate: string;
  category: 'savings' | 'investment' | 'debt-payment' | 'purchase' | 'other';
  priority: 'low' | 'medium' | 'high';
  monthlyContribution?: number;
}

export interface BudgetProgress {
  budgetId: string;
  currentSpent: number;
  allocatedAmount: number;
  percentageUsed: number;
  daysRemaining: number;
  dailyAverage: number;
  projectedSpend: number;
  status: 'on-track' | 'warning' | 'exceeded';
}