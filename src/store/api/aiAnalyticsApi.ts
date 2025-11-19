import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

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

export interface AIInsight {
  id: string;
  type: 'prediction' | 'anomaly' | 'recommendation' | 'pattern' | 'trend';
  title: string;
  description: string;
  data: any;
  confidence: number;
  priority: 'low' | 'medium' | 'high';
  category: string;
  isRead: boolean;
  isActioned: boolean;
  createdAt: string;
  expiresAt?: string;
}

export const aiAnalyticsApi = createApi({
  reducerPath: 'aiAnalyticsApi',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['AIInsight', 'Prediction', 'Anomaly', 'Recommendation'],
  endpoints: (builder) => ({
    // Cash Flow Predictions
    getCashFlowPredictions: builder.query<CashFlowPrediction[], {
      startDate: string;
      endDate: string;
      modelType?: 'linear' | 'arima' | 'neural';
    }>({
      query: ({ startDate, endDate, modelType }) => ({
        url: 'ai/predictions/cash-flow',
        params: { startDate, endDate, modelType },
      }),
      providesTags: ['Prediction'],
    }),

    generateCashFlowPrediction: builder.mutation<CashFlowPrediction, {
      period: string;
      modelType?: 'linear' | 'arima' | 'neural';
    }>({
      query: ({ period, modelType }) => ({
        url: 'ai/predictions/cash-flow',
        method: 'POST',
        body: { period, modelType },
      }),
      invalidatesTags: ['Prediction'],
    }),

    // Anomaly Detection
    getExpenseAnomalies: builder.query<ExpenseAnomaly[], {
      startDate: string;
      endDate: string;
      severity?: 'low' | 'medium' | 'high';
      category?: string;
    }>({
      query: ({ startDate, endDate, severity, category }) => ({
        url: 'ai/anomalies/expenses',
        params: { startDate, endDate, severity, category },
      }),
      providesTags: ['Anomaly'],
    }),

    detectAnomalies: builder.mutation<ExpenseAnomaly[], {
      transactionIds?: string[];
      dateRange?: { startDate: string; endDate: string };
    }>({
      query: (data) => ({
        url: 'ai/anomalies/detect',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Anomaly'],
    }),

    reviewAnomaly: builder.mutation<ExpenseAnomaly, {
      anomalyId: string;
      isLegitimate: boolean;
      notes?: string;
    }>({
      query: ({ anomalyId, isLegitimate, notes }) => ({
        url: `ai/anomalies/${anomalyId}/review`,
        method: 'POST',
        body: { isLegitimate, notes },
      }),
      invalidatesTags: ['Anomaly'],
    }),

    // Revenue Forecasting
    getRevenueForecasts: builder.query<RevenueForecast[], {
      startDate: string;
      endDate: string;
      forecastHorizon?: number; // months
    }>({
      query: ({ startDate, endDate, forecastHorizon }) => ({
        url: 'ai/forecasts/revenue',
        params: { startDate, endDate, forecastHorizon },
      }),
      providesTags: ['Prediction'],
    }),

    generateRevenueForecast: builder.mutation<RevenueForecast, {
      horizon: number; // months
      factors?: string[];
    }>({
      query: ({ horizon, factors }) => ({
        url: 'ai/forecasts/revenue',
        method: 'POST',
        body: { horizon, factors },
      }),
      invalidatesTags: ['Prediction'],
    }),

    // Smart Recommendations
    getRecommendations: builder.query<SmartRecommendation[], {
      type?: 'cost_saving' | 'revenue_optimization' | 'tax_optimization' | 'cash_flow' | 'investment';
      priority?: 'low' | 'medium' | 'high';
      category?: string;
      limit?: number;
    }>({
      query: ({ type, priority, category, limit }) => ({
        url: 'ai/recommendations',
        params: { type, priority, category, limit },
      }),
      providesTags: ['Recommendation'],
    }),

    generateRecommendations: builder.mutation<SmartRecommendation[], {
      focusAreas?: string[];
      timeHorizon?: 'short' | 'medium' | 'long';
    }>({
      query: ({ focusAreas, timeHorizon }) => ({
        url: 'ai/recommendations/generate',
        method: 'POST',
        body: { focusAreas, timeHorizon },
      }),
      invalidatesTags: ['Recommendation'],
    }),

    implementRecommendation: builder.mutation<SmartRecommendation, {
      recommendationId: string;
      implementationNotes?: string;
    }>({
      query: ({ recommendationId, implementationNotes }) => ({
        url: `ai/recommendations/${recommendationId}/implement`,
        method: 'POST',
        body: { implementationNotes },
      }),
      invalidatesTags: ['Recommendation'],
    }),

    // Financial Health Score
    getFinancialHealthScore: builder.query<FinancialHealthScore, {
      period?: string; // YYYY-MM
      includeBenchmarks?: boolean;
    }>({
      query: ({ period, includeBenchmarks }) => ({
        url: 'ai/financial-health',
        params: { period, includeBenchmarks },
      }),
      providesTags: ['AIInsight'],
    }),

    calculateFinancialHealth: builder.mutation<FinancialHealthScore, {
      customWeights?: {
        cashFlow?: number;
        profitability?: number;
        liquidity?: number;
        growth?: number;
        efficiency?: number;
      };
    }>({
      query: (customWeights) => ({
        url: 'ai/financial-health/calculate',
        method: 'POST',
        body: customWeights,
      }),
      invalidatesTags: ['AIInsight'],
    }),

    // Spending Patterns
    getSpendingPatterns: builder.query<SpendingPattern[], {
      startDate: string;
      endDate: string;
      categories?: string[];
      includePredictions?: boolean;
    }>({
      query: ({ startDate, endDate, categories, includePredictions }) => ({
        url: 'ai/patterns/spending',
        params: { startDate, endDate, categories, includePredictions },
      }),
      providesTags: ['AIInsight'],
    }),

    analyzeSpendingPatterns: builder.mutation<SpendingPattern[], {
      timeHorizon: number; // months
      categories?: string[];
    }>({
      query: ({ timeHorizon, categories }) => ({
        url: 'ai/patterns/spending/analyze',
        method: 'POST',
        body: { timeHorizon, categories },
      }),
      invalidatesTags: ['AIInsight'],
    }),

    // AI Insights Management
    getAIInsights: builder.query<AIInsight[], {
      type?: 'prediction' | 'anomaly' | 'recommendation' | 'pattern' | 'trend';
      isRead?: boolean;
      priority?: 'low' | 'medium' | 'high';
      limit?: number;
    }>({
      query: ({ type, isRead, priority, limit }) => ({
        url: 'ai/insights',
        params: { type, isRead, priority, limit },
      }),
      providesTags: ['AIInsight'],
    }),

    markInsightAsRead: builder.mutation<AIInsight, string>({
      query: (insightId) => ({
        url: `ai/insights/${insightId}/read`,
        method: 'POST',
      }),
      invalidatesTags: ['AIInsight'],
    }),

    markInsightAsActioned: builder.mutation<AIInsight, {
      insightId: string;
      actionNotes?: string;
    }>({
      query: ({ insightId, actionNotes }) => ({
        url: `ai/insights/${insightId}/action`,
        method: 'POST',
        body: { actionNotes },
      }),
      invalidatesTags: ['AIInsight'],
    }),

    // Model Training and Management
    retrainModels: builder.mutation<{
      models: string[];
      trainingDataPeriod: { startDate: string; endDate: string };
      results: Array<{
        model: string;
        accuracy: number;
        trainingTime: number;
      }>;
    }, {
      models?: string[];
      forceRetrain?: boolean;
    }>({
      query: ({ models, forceRetrain }) => ({
        url: 'ai/models/retrain',
        method: 'POST',
        body: { models, forceRetrain },
      }),
    }),

    getModelPerformance: builder.query<Array<{
      model: string;
      accuracy: number;
      lastTrained: string;
      version: string;
      status: 'active' | 'training' | 'deprecated';
    }>, void>({
      query: () => ({
        url: 'ai/models/performance',
      }),
    }),

    // Advanced Analytics
    getPredictiveAccuracy: builder.query<{
      model: string;
      period: string;
      actualVsPredicted: Array<{
        period: string;
        actual: number;
        predicted: number;
        error: number;
        errorPercentage: number;
      }>;
      overallAccuracy: number;
      mape: number; // Mean Absolute Percentage Error
    }, {
      model: string;
      startDate: string;
      endDate: string;
    }>({
      query: ({ model, startDate, endDate }) => ({
        url: 'ai/analytics/accuracy',
        params: { model, startDate, endDate },
      }),
    }),

    getFeatureImportance: builder.query<Array<{
      feature: string;
      importance: number;
      description: string;
      category: string;
    }>, {
      model: string;
      predictionType: 'revenue' | 'expenses' | 'cash_flow';
    }>({
      query: ({ model, predictionType }) => ({
        url: 'ai/analytics/feature-importance',
        params: { model, predictionType },
      }),
    }),
  }),
});

export const {
  useGetCashFlowPredictionsQuery,
  useGenerateCashFlowPredictionMutation,
  useGetExpenseAnomaliesQuery,
  useDetectAnomaliesMutation,
  useReviewAnomalyMutation,
  useGetRevenueForecastsQuery,
  useGenerateRevenueForecastMutation,
  useGetRecommendationsQuery,
  useGenerateRecommendationsMutation,
  useImplementRecommendationMutation,
  useGetFinancialHealthScoreQuery,
  useCalculateFinancialHealthMutation,
  useGetSpendingPatternsQuery,
  useAnalyzeSpendingPatternsMutation,
  useGetAIInsightsQuery,
  useMarkInsightAsReadMutation,
  useMarkInsightAsActionedMutation,
  useRetrainModelsMutation,
  useGetModelPerformanceQuery,
  useGetPredictiveAccuracyQuery,
  useGetFeatureImportanceQuery,
} = aiAnalyticsApi;