export interface AIInsight {
  id: string;
  userId: string;
  type: 'expense_alert' | 'revenue_prediction' | 'cost_reduction' | 'risk_assessment' | 'growth_recommendation';
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high';
  isRead: boolean;
  createdAt: string;
}

export interface FinancialMetrics {
  monthlyRevenue: number;
  monthlyExpenses: number;
  profitMargin: number;
  revenueGrowth: number;
  expenseGrowth: number;
  predictedRevenue: number;
  healthScore: number;
}

export interface ExpenseCategory {
  name: string;
  amount: number;
  percentage: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}