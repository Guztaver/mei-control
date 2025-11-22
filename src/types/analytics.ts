export interface CashFlowPrediction {
    period: string; // YYYY-MM
    predictedIncome: number;
    predictedExpenses: number;
    predictedNetCashFlow: number;
    confidence: number; // 0-1
    factors: string[];
    modelVersion: string;
    generatedAt: string;
}

export interface ExpenseAnomaly {
    id: string;
    transactionId: string;
    description: string;
    amount: number;
    category: string;
    date: string;
    anomalyScore: number; // 0-1, higher = more anomalous
    anomalyType: 'amount' | 'frequency' | 'category' | 'timing';
    expectedAmount?: number;
    expectedFrequency?: number;
    reason: string;
    severity: 'low' | 'medium' | 'high';
    isReviewed: boolean;
    createdAt: string;
}

export interface RevenueForecast {
    period: string;
    forecastAmount: number;
    confidenceInterval: {
        lower: number;
        upper: number;
    };
    growthRate: number;
    seasonalityFactor: number;
    keyDrivers: Array<{
        factor: string;
        impact: number;
        description: string;
    }>;
    accuracy: number;
    generatedAt: string;
}

export interface SmartRecommendation {
    id: string;
    type: 'cost_saving' | 'revenue_optimization' | 'tax_optimization' | 'cash_flow' | 'investment';
    title: string;
    description: string;
    impact: {
        potentialSavings?: number;
        potentialRevenue?: number;
        timeToImplement: string;
        effort: 'low' | 'medium' | 'high';
    };
    actionSteps: string[];
    priority: 'low' | 'medium' | 'high';
    category: string;
    isImplemented: boolean;
    implementationDate?: string;
    createdAt: string;
    expiresAt?: string;
}

export interface FinancialHealthScore {
    overall: number; // 0-100
    components: {
        cashFlow: number;
        profitability: number;
        liquidity: number;
        growth: number;
        efficiency: number;
    };
    trends: {
        direction: 'improving' | 'stable' | 'declining';
        change: number; // percentage change
        period: string;
    };
    benchmarks: {
        industry: number;
        region: number;
        businessSize: number;
    };
    recommendations: string[];
    calculatedAt: string;
}

export interface SpendingPattern {
    category: string;
    amount: number;
    percentage: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    trendPercentage: number;
    seasonality: {
        hasSeasonality: boolean;
        peakMonths: number[];
        lowMonths: number[];
    };
    predictions: {
        nextMonth: number;
        nextQuarter: number;
        confidence: number;
    };
}
