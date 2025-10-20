import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS, SPACING } from '@/utils/constants';
import { Card } from '@/components/common/Card';
import { PieChart } from '@/components/charts/PieChart';
import { BarChart } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { RootState, AppDispatch } from '@/store';
import { useGetInsightsQuery } from '@/store/api/insightsApi';
import { useGetTransactionsQuery } from '@/store/api/transactionApi';
import { useGetPixTransactionsQuery } from '@/store/api/pixApi';
import { useGetNFEsQuery } from '@/store/api/nfeApi';
import AIInsightsService, { AIInsight, FinancialPrediction } from '@/services/aiInsightsService';

interface InsightData {
  revenueTrend: Array<{ month: string; value: number }>;
  categoryBreakdown: Array<{ name: string; value: number; color: string }>;
  monthlyComparison: Array<{ month: string; income: number; expenses: number }>;
  topCategories: Array<{ category: string; amount: number; percentage: number }>;
  predictions: {
    nextMonthRevenue: number;
    nextMonthExpenses: number;
    recommendedSavings: number;
  };
  recommendations: Array<{
    type: 'cost' | 'revenue' | 'tax' | 'efficiency';
    title: string;
    description: string;
    impact: 'high' | 'medium' | 'low';
  }>;
}

export const InsightsScreen: React.FC = () => {
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [aiInsights, setAiInsights] = useState<AIInsight[]>([]);
  const [predictions, setPredictions] = useState<FinancialPrediction[]>([]);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  
  const { data: insights, isLoading, error, refetch } = useGetInsightsQuery({
    period: selectedPeriod,
  });

  const { data: transactions } = useGetTransactionsQuery({});
  const { data: pixTransactions } = useGetPixTransactionsQuery({});
  const { data: nfes } = useGetNFEsQuery({});

  const aiService = AIInsightsService.getInstance();

  const generateAIInsights = async () => {
    if (!transactions || !pixTransactions || !nfes) return;
    
    setIsGeneratingInsights(true);
    try {
      const [insights, predictions] = await Promise.all([
        aiService.generateInsights(transactions, pixTransactions, nfes),
        aiService.generatePredictions(transactions, pixTransactions)
      ]);
      
      setAiInsights(insights);
      setPredictions(predictions);
    } catch (error) {
      console.error('Error generating AI insights:', error);
      Alert.alert('Erro', 'Não foi possível gerar insights de IA.');
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  useEffect(() => {
    if (transactions && pixTransactions && nfes) {
      generateAIInsights();
    }
  }, [transactions, pixTransactions, nfes]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetch(),
      generateAIInsights()
    ]);
    setRefreshing(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high': return COLORS.error;
      case 'medium': return COLORS.warning;
      case 'low': return COLORS.success;
      default: return COLORS.textSecondary;
    }
  };

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'cost': return '💰';
      case 'revenue': return '📈';
      case 'tax': return '📋';
      case 'efficiency': return '⚡';
      default: return '💡';
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner size="large" />
        <Text style={styles.loadingText}>Carregando insights...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Não foi possível carregar os insights</Text>
        <TouchableOpacity style={styles.retryButton} onPress={refetch}>
          <Text style={styles.retryButtonText}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Insights de IA</Text>
        <Text style={styles.subtitle}>Recomendações inteligentes para seu negócio</Text>
        
        <View style={styles.periodSelector}>
          {(['month', 'quarter', 'year'] as const).map((period) => (
            <TouchableOpacity
              key={period}
              style={[
                styles.periodButton,
                selectedPeriod === period && styles.periodButtonSelected,
              ]}
              onPress={() => setSelectedPeriod(period)}
            >
              <Text
                style={[
                  styles.periodButtonText,
                  selectedPeriod === period && styles.periodButtonTextSelected,
                ]}
              >
                {period === 'month' ? 'Mês' : period === 'quarter' ? 'Trimestre' : 'Ano'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Revenue Trend */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Tendência de Faturamento</Text>
        {insights?.revenueTrend && (
          <LineChart
            data={insights.revenueTrend}
            height={200}
            color={COLORS.primary}
          />
        )}
      </Card>

      {/* Category Breakdown */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Distribuição por Categoria</Text>
        {insights?.categoryBreakdown && (
          <PieChart
            data={insights.categoryBreakdown}
            height={200}
          />
        )}
      </Card>

      {/* Monthly Comparison */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Receitas vs Despesas</Text>
        {insights?.monthlyComparison && (
          <BarChart
            data={insights.monthlyComparison}
            height={200}
          />
        )}
      </Card>

      {/* Top Categories */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Principais Categorias</Text>
        {insights?.topCategories?.map((category, index) => (
          <View key={index} style={styles.categoryItem}>
            <View style={styles.categoryInfo}>
              <Text style={styles.categoryName}>{category.category}</Text>
              <Text style={styles.categoryAmount}>{formatCurrency(category.amount)}</Text>
            </View>
            <View style={styles.categoryBar}>
              <View
                style={[
                  styles.categoryBarFill,
                  { width: `${category.percentage}%` },
                ]}
              />
            </View>
            <Text style={styles.categoryPercentage}>{category.percentage}%</Text>
          </View>
        ))}
      </Card>

      {/* Predictions */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Previsões para o Próximo Mês</Text>
        
        <View style={styles.predictionItem}>
          <Text style={styles.predictionLabel}>Receita Prevista:</Text>
          <Text style={styles.predictionValue}>
            {insights?.predictions && formatCurrency(insights.predictions.nextMonthRevenue)}
          </Text>
        </View>
        
        <View style={styles.predictionItem}>
          <Text style={styles.predictionLabel}>Despesas Previstas:</Text>
          <Text style={styles.predictionValue}>
            {insights?.predictions && formatCurrency(insights.predictions.nextMonthExpenses)}
          </Text>
        </View>
        
        <View style={styles.predictionItem}>
          <Text style={styles.predictionLabel}>Economia Recomendada:</Text>
          <Text style={[styles.predictionValue, styles.predictionValueHighlight]}>
            {insights?.predictions && formatCurrency(insights.predictions.recommendedSavings)}
          </Text>
        </View>
      </Card>

      {/* AI-Powered Insights */}
      <Card style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.cardTitle}>Insights Inteligentes</Text>
          <TouchableOpacity onPress={generateAIInsights} disabled={isGeneratingInsights}>
            <Text style={styles.refreshText}>
              {isGeneratingInsights ? 'Analisando...' : 'Atualizar'}
            </Text>
          </TouchableOpacity>
        </View>
        
        {aiInsights.length > 0 ? (
          aiInsights.slice(0, 5).map((insight, index) => (
            <View key={insight.id} style={styles.recommendationItem}>
              <View style={styles.recommendationHeader}>
                <Text style={styles.recommendationIcon}>
                  {getRecommendationIcon(insight.type)}
                </Text>
                <View style={styles.recommendationTitleContainer}>
                  <Text style={styles.recommendationTitle}>{insight.title}</Text>
                  <View style={styles.insightMeta}>
                    <View style={styles.impactBadge}>
                      <Text style={[
                        styles.impactText,
                        { color: getImpactColor(insight.impact) }
                      ]}>
                        {insight.impact === 'high' ? 'Alto' : 
                         insight.impact === 'medium' ? 'Médio' : 'Baixo'} impacto
                      </Text>
                    </View>
                    <Text style={styles.confidenceText}>
                      {insight.confidence}% confiança
                    </Text>
                  </View>
                </View>
              </View>
              <Text style={styles.recommendationDescription}>
                {insight.description}
              </Text>
              {insight.actionable && insight.suggestedActions && (
                <View style={styles.suggestedActions}>
                  <Text style={styles.actionsTitle}>Ações sugeridas:</Text>
                  {insight.suggestedActions.map((action, actionIndex) => (
                    <Text key={actionIndex} style={styles.actionItem}>
                      • {action}
                    </Text>
                  ))}
                </View>
              )}
            </View>
          ))
        ) : (
          <View style={styles.noInsightsContainer}>
            <Text style={styles.noInsightsText}>
              {isGeneratingInsights ? 'Analisando seus dados...' : 'Nenhum insight disponível no momento'}
            </Text>
          </View>
        )}
      </Card>

      {/* Financial Predictions */}
      {predictions.length > 0 && (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Previsões Financeiras</Text>
          {predictions.map((prediction, index) => (
            <View key={prediction.period} style={styles.predictionItem}>
              <Text style={styles.predictionPeriod}>
                {new Date(prediction.period + '-01').toLocaleDateString('pt-BR', { 
                  month: 'long', 
                  year: 'numeric' 
                })}
              </Text>
              <View style={styles.predictionValues}>
                <View style={styles.predictionRow}>
                  <Text style={styles.predictionLabel}>Receita Prevista:</Text>
                  <Text style={styles.predictionValue}>
                    {formatCurrency(prediction.predictedRevenue)}
                  </Text>
                </View>
                <View style={styles.predictionRow}>
                  <Text style={styles.predictionLabel}>Despesas Previstas:</Text>
                  <Text style={styles.predictionValue}>
                    {formatCurrency(prediction.predictedExpenses)}
                  </Text>
                </View>
                <View style={styles.predictionRow}>
                  <Text style={styles.predictionLabel}>Lucro Previsto:</Text>
                  <Text style={[
                    styles.predictionValue,
                    prediction.predictedProfit >= 0 ? styles.profitPositive : styles.profitNegative
                  ]}>
                    {formatCurrency(prediction.predictedProfit)}
                  </Text>
                </View>
                <View style={styles.confidenceBar}>
                  <Text style={styles.confidenceLabel}>
                    Confiança: {prediction.confidence}%
                  </Text>
                  <View style={styles.confidenceTrack}>
                    <View 
                      style={[
                        styles.confidenceFill,
                        { width: `${prediction.confidence}%` }
                      ]} 
                    />
                  </View>
                </View>
              </View>
            </View>
          ))}
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  retryButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
  },
  retryButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },
  header: {
    padding: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: SPACING.xs,
  },
  periodButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: 6,
  },
  periodButtonSelected: {
    backgroundColor: COLORS.primary,
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  periodButtonTextSelected: {
    color: COLORS.white,
  },
  card: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.lg,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  categoryAmount: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  categoryBar: {
    flex: 2,
    height: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 4,
    marginHorizontal: SPACING.md,
    overflow: 'hidden',
  },
  categoryBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  categoryPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    width: 40,
    textAlign: 'right',
  },
  predictionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  predictionLabel: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  predictionValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  predictionValueHighlight: {
    color: COLORS.success,
  },
  recommendationItem: {
    marginBottom: SPACING.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
  },
  recommendationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  recommendationIcon: {
    fontSize: 20,
    marginRight: SPACING.md,
  },
  recommendationTitleContainer: {
    flex: 1,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  impactBadge: {
    alignSelf: 'flex-start',
  },
  impactText: {
    fontSize: 12,
    fontWeight: '500',
  },
  recommendationDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  refreshText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
  },
  insightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  confidenceText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  suggestedActions: {
    marginTop: SPACING.sm,
    padding: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: 6,
  },
  actionsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  actionItem: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  noInsightsContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  noInsightsText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  predictionPeriod: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  predictionValues: {
    gap: SPACING.sm,
  },
  predictionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  predictionLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  predictionValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  profitPositive: {
    color: COLORS.success,
  },
  profitNegative: {
    color: COLORS.error,
  },
  confidenceBar: {
    marginTop: SPACING.sm,
  },
  confidenceLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  confidenceTrack: {
    height: 4,
    backgroundColor: COLORS.surface,
    borderRadius: 2,
    overflow: 'hidden',
  },
  confidenceFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
});