import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { LineChart } from '@/components/charts/LineChart';
import { BarChart } from '@/components/charts/BarChart';
import { PieChart } from '@/components/charts/PieChart';

import {
  useGetCashFlowPredictionsQuery,
  useGetExpenseAnomaliesQuery,
  useGetRevenueForecastsQuery,
  useGetRecommendationsQuery,
  useGetFinancialHealthScoreQuery,
  useGetSpendingPatternsQuery,
  useGetAIInsightsQuery,
  useMarkInsightAsReadMutation,
  useImplementRecommendationMutation,
} from '@/store/api/aiAnalyticsApi';

import { formatCurrency, formatDate } from '@/utils/formatters';
import { COLORS, SPACING } from '@/utils/constants';
import { responsive, getSpacing, chartDimensions } from '@/utils/responsive';

import {
  CashFlowPrediction,
  ExpenseAnomaly,
  RevenueForecast,
  SmartRecommendation,
  FinancialHealthScore,
  SpendingPattern,
  AIInsight,
} from '@/store/api/aiAnalyticsApi';

type AIAnalyticsNavigationProp = NativeStackNavigationProp<any>;

const { width: screenWidth } = Dimensions.get('window');

export const AIAnalyticsScreen: React.FC = () => {
  const navigation = useNavigation<AIAnalyticsNavigationProp>();
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'predictions' | 'anomalies' | 'recommendations' | 'insights'>('predictions');
  const [selectedPeriod, setSelectedPeriod] = useState<'3months' | '6months' | '1year'>('3months');

  // Calculate date ranges
  const getDateRange = () => {
    const endDate = new Date();
    const startDate = new Date();
    
    switch (selectedPeriod) {
      case '3months':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case '6months':
        startDate.setMonth(startDate.getMonth() - 6);
        break;
      case '1year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }
    
    return {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
    };
  };

  const { startDate, endDate } = getDateRange();

  // API queries
  const {
    data: cashFlowPredictions,
    isLoading: predictionsLoading,
    refetch: refetchPredictions,
  } = useGetCashFlowPredictionsQuery({ startDate, endDate });

  const {
    data: expenseAnomalies,
    isLoading: anomaliesLoading,
    refetch: refetchAnomalies,
  } = useGetExpenseAnomaliesQuery({ startDate, endDate });

  const {
    data: revenueForecasts,
    isLoading: forecastsLoading,
    refetch: refetchForecasts,
  } = useGetRevenueForecastsQuery({ startDate, endDate });

  const {
    data: recommendations,
    isLoading: recommendationsLoading,
    refetch: refetchRecommendations,
  } = useGetRecommendationsQuery({ priority: 'high', limit: 10 });

  const {
    data: financialHealth,
    isLoading: healthLoading,
    refetch: refetchHealth,
  } = useGetFinancialHealthScoreQuery({ period: endDate.slice(0, 7), includeBenchmarks: true });

  const {
    data: spendingPatterns,
    isLoading: patternsLoading,
    refetch: refetchPatterns,
  } = useGetSpendingPatternsQuery({ startDate, endDate, includePredictions: true });

  const {
    data: aiInsights,
    isLoading: insightsLoading,
    refetch: refetchInsights,
  } = useGetAIInsightsQuery({ isRead: false, priority: 'high', limit: 20 });

  const [markInsightAsRead] = useMarkInsightAsReadMutation();
  const [implementRecommendation] = useImplementRecommendationMutation();

  const isLoading = predictionsLoading || anomaliesLoading || forecastsLoading || 
                  recommendationsLoading || healthLoading || patternsLoading || insightsLoading;

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetchPredictions(),
      refetchAnomalies(),
      refetchForecasts(),
      refetchRecommendations(),
      refetchHealth(),
      refetchPatterns(),
      refetchInsights(),
    ]);
    setRefreshing(false);
  };

  const handleInsightPress = async (insight: AIInsight) => {
    if (!insight.isRead) {
      try {
        await markInsightAsRead(insight.id).unwrap();
      } catch (error) {
        console.error('Failed to mark insight as read:', error);
      }
    }
    
    Alert.alert(
      insight.title,
      insight.description,
      [
        { text: 'Fechar', style: 'cancel' },
        { text: 'Ver Detalhes', onPress: () => {/* Navigate to detail */} },
      ]
    );
  };

  const handleRecommendationPress = async (recommendation: SmartRecommendation) => {
    Alert.alert(
      recommendation.title,
      recommendation.description,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Implementar', 
          onPress: async () => {
            try {
              await implementRecommendation({
                recommendationId: recommendation.id,
                implementationNotes: 'Implementado via app',
              }).unwrap();
              Alert.alert('Sucesso', 'Recomendação implementada com sucesso!');
            } catch (error) {
              Alert.alert('Erro', 'Falha ao implementar recomendação');
            }
          }
        },
      ]
    );
  };

  const handleAnomalyPress = (anomaly: ExpenseAnomaly) => {
    Alert.alert(
      'Anomalia Detectada',
      `${anomaly.description}\n\nValor: ${formatCurrency(anomaly.amount)}\n${anomaly.reason}`,
      [
        { text: 'Ignorar', style: 'cancel' },
        { text: 'Investigar', onPress: () => {/* Navigate to transaction */} },
      ]
    );
  };

  // Prepare chart data
  const cashFlowChartData = cashFlowPredictions ? {
    labels: cashFlowPredictions.map(p => new Date(p.period).toLocaleDateString('pt-BR', { month: 'short' })),
    datasets: [
      {
        data: cashFlowPredictions.map(p => p.predictedIncome),
        color: () => COLORS.success,
        strokeWidth: 2,
      },
      {
        data: cashFlowPredictions.map(p => p.predictedExpenses),
        color: () => COLORS.error,
        strokeWidth: 2,
      },
      {
        data: cashFlowPredictions.map(p => p.predictedNetCashFlow),
        color: () => COLORS.primary,
        strokeWidth: 3,
      },
    ],
  } : null;

  const spendingPatternChartData = spendingPatterns?.slice(0, 5).map((pattern, index) => ({
    name: pattern.category,
    population: Math.round(pattern.amount),
    color: [
      COLORS.primary,
      COLORS.secondary,
      COLORS.warning,
      COLORS.error,
      COLORS.info,
    ][index % 5],
    legendFontColor: COLORS.text,
    legendFontSize: 12,
  })) || [];

  const revenueForecastChartData = revenueForecasts ? {
    labels: revenueForecasts.map(f => new Date(f.period).toLocaleDateString('pt-BR', { month: 'short' })),
    datasets: [
      {
        data: revenueForecasts.map(f => f.forecastAmount),
        color: () => COLORS.primary,
        strokeWidth: 3,
      },
      {
        data: revenueForecasts.map(f => f.confidenceInterval.upper),
        color: () => COLORS.primary + '40',
        strokeWidth: 1,
      },
      {
        data: revenueForecasts.map(f => f.confidenceInterval.lower),
        color: () => COLORS.primary + '40',
        strokeWidth: 1,
      },
    ],
  } : null;

  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return COLORS.success;
    if (score >= 60) return COLORS.warning;
    return COLORS.error;
  };

  const getAnomalySeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return COLORS.error;
      case 'medium': return COLORS.warning;
      case 'low': return COLORS.info;
      default: return COLORS.textSecondary;
    }
  };

  const getRecommendationPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return COLORS.error;
      case 'medium': return COLORS.warning;
      case 'low': return COLORS.info;
      default: return COLORS.textSecondary;
    }
  };

  if (isLoading && !cashFlowPredictions && !expenseAnomalies && !recommendations) {
    return <LoadingSpinner fullScreen text="Carregando análises de IA..." />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Análises de IA</Text>
        <Text style={styles.subtitle}>Insights inteligentes para seu negócio</Text>
      </View>

      {/* Financial Health Score */}
      {financialHealth && (
        <Card style={styles.healthCard}>
          <Text style={styles.healthTitle}>Saúde Financeira</Text>
          <View style={styles.healthScoreContainer}>
            <Text style={[styles.healthScore, { color: getHealthScoreColor(financialHealth.overall) }]}>
              {financialHealth.overall}/100
            </Text>
            <View style={styles.healthComponents}>
              <View style={styles.healthComponent}>
                <Text style={styles.componentLabel}>Fluxo</Text>
                <Text style={styles.componentValue}>{financialHealth.components.cashFlow}</Text>
              </View>
              <View style={styles.healthComponent}>
                <Text style={styles.componentLabel}>Rentabilidade</Text>
                <Text style={styles.componentValue}>{financialHealth.components.profitability}</Text>
              </View>
              <View style={styles.healthComponent}>
                <Text style={styles.componentLabel}>Crescimento</Text>
                <Text style={styles.componentValue}>{financialHealth.components.growth}</Text>
              </View>
            </View>
          </View>
        </Card>
      )}

      {/* Period Selector */}
      <View style={styles.periodContainer}>
        <Text style={styles.sectionTitle}>Período de Análise</Text>
        <View style={styles.periodButtons}>
          {[
            { key: '3months', label: '3 Meses' },
            { key: '6months', label: '6 Meses' },
            { key: '1year', label: '1 Ano' },
          ].map((period) => (
            <TouchableOpacity
              key={period.key}
              style={[
                styles.periodButton,
                selectedPeriod === period.key && styles.activePeriodButton,
              ]}
              onPress={() => setSelectedPeriod(period.key as any)}
            >
              <Text style={[
                styles.periodButtonText,
                selectedPeriod === period.key && styles.activePeriodButtonText,
              ]}>
                {period.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        {[
          { key: 'predictions', label: 'Previsões', count: cashFlowPredictions?.length || 0 },
          { key: 'anomalies', label: 'Anomalias', count: expenseAnomalies?.length || 0 },
          { key: 'recommendations', label: 'Recomendações', count: recommendations?.length || 0 },
          { key: 'insights', label: 'Insights', count: aiInsights?.length || 0 },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && styles.activeTab,
            ]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Text style={[
              styles.tabText,
              activeTab === tab.key && styles.activeTabText,
            ]}>
              {tab.label} ({tab.count})
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Predictions Tab */}
      {activeTab === 'predictions' && (
        <View style={styles.tabContent}>
          {/* Cash Flow Predictions Chart */}
          {cashFlowChartData && (
            <Card style={styles.chartCard}>
              <Text style={styles.chartTitle}>Previsão de Fluxo de Caixa</Text>
              <LineChart
                data={cashFlowChartData}
                width={chartDimensions.width}
                height={chartDimensions.height}
              />
            </Card>
          )}

          {/* Revenue Forecast Chart */}
          {revenueForecastChartData && (
            <Card style={styles.chartCard}>
              <Text style={styles.chartTitle}>Previsão de Receita</Text>
              <LineChart
                data={revenueForecastChartData}
                width={chartDimensions.width}
                height={chartDimensions.height}
              />
            </Card>
          )}

          {/* Spending Patterns */}
          {spendingPatternChartData.length > 0 && (
            <Card style={styles.chartCard}>
              <Text style={styles.chartTitle}>Padrões de Gastos</Text>
              <PieChart
                data={spendingPatternChartData}
                width={chartDimensions.width}
                height={chartDimensions.height + 20}
              />
            </Card>
          )}
        </View>
      )}

      {/* Anomalies Tab */}
      {activeTab === 'anomalies' && (
        <View style={styles.tabContent}>
          <Text style={styles.sectionTitle}>Anomalias Detectadas</Text>
          {expenseAnomalies && expenseAnomalies.length > 0 ? (
            expenseAnomalies.map((anomaly) => (
              <Card key={anomaly.id} style={styles.anomalyCard} onPress={() => handleAnomalyPress(anomaly)}>
                <View style={styles.anomalyHeader}>
                  <Text style={styles.anomalyTitle}>{anomaly.description}</Text>
                  <View style={[styles.severityBadge, { backgroundColor: getAnomalySeverityColor(anomaly.severity) }]}>
                    <Text style={styles.severityText}>{anomaly.severity.toUpperCase()}</Text>
                  </View>
                </View>
                <Text style={styles.anomalyAmount}>{formatCurrency(anomaly.amount)}</Text>
                <Text style={styles.anomalyReason}>{anomaly.reason}</Text>
                <Text style={styles.anomalyDate}>{formatDate(new Date(anomaly.date))}</Text>
              </Card>
            ))
          ) : (
            <Card style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Nenhuma anomalia detectada</Text>
              <Text style={styles.emptySubtitle}>Suas finanças estão indo bem!</Text>
            </Card>
          )}
        </View>
      )}

      {/* Recommendations Tab */}
      {activeTab === 'recommendations' && (
        <View style={styles.tabContent}>
          <Text style={styles.sectionTitle}>Recomendações Inteligentes</Text>
          {recommendations && recommendations.length > 0 ? (
            recommendations.map((recommendation) => (
              <Card key={recommendation.id} style={styles.recommendationCard} onPress={() => handleRecommendationPress(recommendation)}>
                <View style={styles.recommendationHeader}>
                  <Text style={styles.recommendationTitle}>{recommendation.title}</Text>
                  <View style={[styles.priorityBadge, { backgroundColor: getRecommendationPriorityColor(recommendation.priority) }]}>
                    <Text style={styles.priorityText}>{recommendation.priority.toUpperCase()}</Text>
                  </View>
                </View>
                <Text style={styles.recommendationDescription}>{recommendation.description}</Text>
                {recommendation.impact.potentialSavings && (
                  <Text style={styles.potentialSavings}>
                    Economia potencial: {formatCurrency(recommendation.impact.potentialSavings)}
                  </Text>
                )}
                <Text style={styles.implementationTime}>
                  Tempo para implementar: {recommendation.impact.timeToImplement}
                </Text>
              </Card>
            ))
          ) : (
            <Card style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Nenhuma recomendação no momento</Text>
              <Text style={styles.emptySubtitle}>Continue monitorando suas finanças</Text>
            </Card>
          )}
        </View>
      )}

      {/* Insights Tab */}
      {activeTab === 'insights' && (
        <View style={styles.tabContent}>
          <Text style={styles.sectionTitle}>Insights Personalizados</Text>
          {aiInsights && aiInsights.length > 0 ? (
            aiInsights.map((insight) => (
              <Card key={insight.id} style={styles.insightCard} onPress={() => handleInsightPress(insight)}>
                <View style={styles.insightHeader}>
                  <Text style={styles.insightTitle}>{insight.title}</Text>
                  <View style={[styles.insightTypeBadge, { backgroundColor: COLORS.primary }]}>
                    <Text style={styles.insightTypeText}>{insight.type}</Text>
                  </View>
                </View>
                <Text style={styles.insightDescription}>{insight.description}</Text>
                <Text style={styles.insightDate}>{formatDate(new Date(insight.createdAt))}</Text>
                {!insight.isRead && <View style={styles.unreadIndicator} />}
              </Card>
            ))
          ) : (
            <Card style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Nenhum insight novo</Text>
              <Text style={styles.emptySubtitle}>Volte mais tarde para atualizações</Text>
            </Card>
          )}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contentContainer: {
    padding: getSpacing(1),
    paddingBottom: getSpacing(2),
  },
  header: {
    marginBottom: getSpacing(1.5),
  },
  title: {
    fontSize: responsive.fontSize.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  subtitle: {
    fontSize: responsive.fontSize.md,
    color: COLORS.textSecondary,
  },
  healthCard: {
    marginBottom: getSpacing(1.5),
    padding: getSpacing(1.5),
  },
  healthTitle: {
    fontSize: responsive.fontSize.lg,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(1),
    textAlign: 'center',
  },
  healthScoreContainer: {
    alignItems: 'center',
  },
  healthScore: {
    fontSize: responsive.fontSize.xxl,
    fontWeight: 'bold',
    marginBottom: getSpacing(1),
  },
  healthComponents: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  healthComponent: {
    alignItems: 'center',
  },
  componentLabel: {
    fontSize: responsive.fontSize.sm,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.25),
  },
  componentValue: {
    fontSize: responsive.fontSize.md,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  periodContainer: {
    marginBottom: getSpacing(1.5),
  },
  sectionTitle: {
    fontSize: responsive.fontSize.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(0.75),
  },
  periodButtons: {
    flexDirection: 'row',
    gap: getSpacing(0.5),
  },
  periodButton: {
    flex: 1,
    paddingVertical: getSpacing(0.75),
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    alignItems: 'center',
  },
  activePeriodButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  periodButtonText: {
    fontSize: responsive.fontSize.sm,
    color: COLORS.text,
    fontWeight: '500',
  },
  activePeriodButtonText: {
    color: COLORS.white,
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: getSpacing(1.5),
    backgroundColor: COLORS.card,
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: getSpacing(0.75),
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: responsive.fontSize.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: COLORS.white,
  },
  tabContent: {
    flex: 1,
  },
  chartCard: {
    marginBottom: getSpacing(1.5),
    padding: getSpacing(1),
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: responsive.fontSize.lg,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(1),
    alignSelf: 'flex-start',
  },
  anomalyCard: {
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
  },
  anomalyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: getSpacing(0.5),
  },
  anomalyTitle: {
    fontSize: responsive.fontSize.md,
    fontWeight: 'bold',
    color: COLORS.text,
    flex: 1,
  },
  severityBadge: {
    paddingHorizontal: getSpacing(0.5),
    paddingVertical: getSpacing(0.25),
    borderRadius: 4,
  },
  severityText: {
    fontSize: responsive.fontSize.xs,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  anomalyAmount: {
    fontSize: responsive.fontSize.lg,
    fontWeight: 'bold',
    color: COLORS.error,
    marginBottom: getSpacing(0.5),
  },
  anomalyReason: {
    fontSize: responsive.fontSize.sm,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.5),
  },
  anomalyDate: {
    fontSize: responsive.fontSize.xs,
    color: COLORS.textSecondary,
  },
  recommendationCard: {
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
  },
  recommendationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: getSpacing(0.5),
  },
  recommendationTitle: {
    fontSize: responsive.fontSize.md,
    fontWeight: 'bold',
    color: COLORS.text,
    flex: 1,
  },
  priorityBadge: {
    paddingHorizontal: getSpacing(0.5),
    paddingVertical: getSpacing(0.25),
    borderRadius: 4,
  },
  priorityText: {
    fontSize: responsive.fontSize.xs,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  recommendationDescription: {
    fontSize: responsive.fontSize.sm,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.75),
  },
  potentialSavings: {
    fontSize: responsive.fontSize.sm,
    fontWeight: 'bold',
    color: COLORS.success,
    marginBottom: getSpacing(0.5),
  },
  implementationTime: {
    fontSize: responsive.fontSize.xs,
    color: COLORS.textSecondary,
  },
  insightCard: {
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
    position: 'relative',
  },
  insightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: getSpacing(0.5),
  },
  insightTitle: {
    fontSize: responsive.fontSize.md,
    fontWeight: 'bold',
    color: COLORS.text,
    flex: 1,
  },
  insightTypeBadge: {
    paddingHorizontal: getSpacing(0.5),
    paddingVertical: getSpacing(0.25),
    borderRadius: 4,
  },
  insightTypeText: {
    fontSize: responsive.fontSize.xs,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  insightDescription: {
    fontSize: responsive.fontSize.sm,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.75),
  },
  insightDate: {
    fontSize: responsive.fontSize.xs,
    color: COLORS.textSecondary,
  },
  unreadIndicator: {
    position: 'absolute',
    top: getSpacing(1),
    right: getSpacing(1),
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  emptyState: {
    padding: getSpacing(2),
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: responsive.fontSize.lg,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(0.5),
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: responsive.fontSize.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});