import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import LocalDataService from '@/services/localDataService';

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
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getCashFlowPredictions(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Prediction'],
    }),

    generateCashFlowPrediction: builder.mutation<CashFlowPrediction, {
      period: string;
      modelType?: 'linear' | 'arima' | 'neural';
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().generateCashFlowPrediction(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Prediction'],
    }),

    // Anomaly Detection
    getExpenseAnomalies: builder.query<ExpenseAnomaly[], {
      startDate: string;
      endDate: string;
      severity?: 'low' | 'medium' | 'high';
      category?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getExpenseAnomalies(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Anomaly'],
    }),

    detectAnomalies: builder.mutation<ExpenseAnomaly[], {
      transactionIds?: string[];
      dateRange?: { startDate: string; endDate: string };
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().detectAnomalies(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Anomaly'],
    }),

    reviewAnomaly: builder.mutation<ExpenseAnomaly, {
      anomalyId: string;
      isLegitimate: boolean;
      notes?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().reviewAnomaly(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Anomaly'],
    }),

    // Revenue Forecasting
    getRevenueForecasts: builder.query<RevenueForecast[], {
      startDate: string;
      endDate: string;
      forecastHorizon?: number; // months
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getRevenueForecasts(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Prediction'],
    }),

    generateRevenueForecast: builder.mutation<RevenueForecast, {
      horizon: number; // months
      factors?: string[];
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().generateRevenueForecast(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Prediction'],
    }),

    // Smart Recommendations
    getRecommendations: builder.query<SmartRecommendation[], {
      type?: 'cost_saving' | 'revenue_optimization' | 'tax_optimization' | 'cash_flow' | 'investment';
      priority?: 'low' | 'medium' | 'high';
      category?: string;
      limit?: number;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getRecommendations(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Recommendation'],
    }),

    generateRecommendations: builder.mutation<SmartRecommendation[], {
      focusAreas?: string[];
      timeHorizon?: 'short' | 'medium' | 'long';
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().generateRecommendations(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Recommendation'],
    }),

    implementRecommendation: builder.mutation<SmartRecommendation, {
      recommendationId: string;
      implementationNotes?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().implementRecommendation(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Recommendation'],
    }),

    // Financial Health Score
    getFinancialHealthScore: builder.query<FinancialHealthScore, {
      period?: string; // YYYY-MM
      includeBenchmarks?: boolean;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getFinancialHealthScore(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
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
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().calculateFinancialHealth(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['AIInsight'],
    }),

    // Spending Patterns
    getSpendingPatterns: builder.query<SpendingPattern[], {
      startDate: string;
      endDate: string;
      categories?: string[];
      includePredictions?: boolean;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getSpendingPatterns(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['AIInsight'],
    }),

    analyzeSpendingPatterns: builder.mutation<SpendingPattern[], {
      timeHorizon: number; // months
      categories?: string[];
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().analyzeSpendingPatterns(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['AIInsight'],
    }),

    // AI Insights Management
    getAIInsights: builder.query<AIInsight[], {
      type?: 'prediction' | 'anomaly' | 'recommendation' | 'pattern' | 'trend';
      isRead?: boolean;
      priority?: 'low' | 'medium' | 'high';
      limit?: number;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getAIInsights();
          // Filter locally since mock service returns all
          let filtered = data;
          if (params.type) filtered = filtered.filter(i => i.type === params.type);
          if (params.isRead !== undefined) filtered = filtered.filter(i => i.isRead === params.isRead);
          if (params.priority) filtered = filtered.filter(i => i.priority === params.priority);
          if (params.limit) filtered = filtered.slice(0, params.limit);
          return { data: filtered };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['AIInsight'],
    }),

    markInsightAsRead: builder.mutation<AIInsight, string>({
      queryFn: async (insightId) => {
        try {
          const data = await LocalDataService.getInstance().markInsightAsRead(insightId);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['AIInsight'],
    }),

    markInsightAsActioned: builder.mutation<AIInsight, {
      insightId: string;
      actionNotes?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().markInsightAsActioned(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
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
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().retrainModels(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    getModelPerformance: builder.query<Array<{
      model: string;
      accuracy: number;
      lastTrained: string;
      version: string;
      status: 'active' | 'training' | 'deprecated';
    }>, void>({
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().getModelPerformance();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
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
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getPredictiveAccuracy(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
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
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getFeatureImportance(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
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