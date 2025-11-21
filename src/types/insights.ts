export interface AIInsight {
  id: string;
  type: 'revenue' | 'expense' | 'cash_flow' | 'tax' | 'efficiency' | 'prediction' | 'opportunity';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  confidence: number;
  actionable: boolean;
  suggestedActions?: string[];
  data?: any;
  createdAt: string;
  isRead?: boolean;
  isActioned?: boolean;
}

export interface FinancialPrediction {
  period: string;
  predictedRevenue: number;
  predictedExpenses: number;
  predictedProfit: number;
  confidence: number;
  factors: Array<{
    name: string;
    impact: number;
    description: string;
  }>;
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

export interface InsightData {
  revenueTrend: Array<{ month: string; value: number }>;
  categoryBreakdown: Array<{ name: string; value: number; color: string }>;
  monthlyComparison: Array<{ month: string; income: number; expenses: number }>;
  topCategories: Array<{ category: string; amount: number; percentage: number }>;
  predictions: {
    nextMonthRevenue: number;
    nextMonthExpenses: number;
    recommendedSavings: number;
  };
  recommendations: AIInsight[];
  financialPredictions: FinancialPrediction[];
}