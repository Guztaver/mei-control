import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  RefreshControl,
  Dimensions 
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '@/navigation/types';

import { SummaryCard } from '@/components/dashboard/SummaryCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { RecentTransactions } from '@/components/dashboard/RecentTransactions';
import { PieChart } from '@/components/charts/PieChart';
import { BarChart } from '@/components/charts/BarChart';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Card } from '@/components/common/Card';

import { useGetTransactionSummaryQuery } from '@/store/api/transactionApi';
import { useGetTransactionsQuery } from '@/store/api/transactionApi';
import { useGetFinancialMetricsQuery } from '@/store/api/insightsApi';
import { useGetExpenseCategoriesQuery } from '@/store/api/insightsApi';

import { COLORS, SPACING } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import {
  responsive,
  isTablet,
  getSpacing,
  getScreenSize,
  layout,
  chartDimensions
} from '@/utils/responsive';

const { width, height } = Dimensions.get('window');

type DashboardScreenNavigationProp = BottomTabNavigationProp<MainTabParamList, 'Dashboard'>;

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<DashboardScreenNavigationProp>();
  const [refreshing, setRefreshing] = useState(false);

  // Get current date for filtering
  const currentDate = new Date();
  const currentMonth = currentDate.toISOString().slice(0, 7);
  const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
  const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0];

  // API queries
  const {
    data: summary,
    isLoading: summaryLoading,
    refetch: refetchSummary,
  } = useGetTransactionSummaryQuery({ startDate, endDate });

  const {
    data: transactions,
    isLoading: transactionsLoading,
    refetch: refetchTransactions,
  } = useGetTransactionsQuery({ startDate, endDate });

  const {
    data: metrics,
    isLoading: metricsLoading,
    refetch: refetchMetrics,
  } = useGetFinancialMetricsQuery({ period: currentMonth });

  const {
    data: expenseCategories,
    isLoading: categoriesLoading,
    refetch: refetchCategories,
  } = useGetExpenseCategoriesQuery({ period: currentMonth });

  const isLoading = summaryLoading || transactionsLoading || metricsLoading || categoriesLoading;

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetchSummary(),
      refetchTransactions(),
      refetchMetrics(),
      refetchCategories(),
    ]);
    setRefreshing(false);
  };

  const handleSeeAllTransactions = () => {
    navigation.navigate('Transactions');
  };

  // Prepare data for charts
  const pieChartData = (Array.isArray(expenseCategories) ? expenseCategories.slice(0, 5) : []).map((category, index) => ({
    name: category.name,
    population: Math.round(category.amount),
    color: [
      COLORS.primary,
      COLORS.secondary,
      COLORS.warning,
      COLORS.error,
      COLORS.info,
    ][index % 5],
    legendFontColor: COLORS.text,
    legendFontSize: 12,
  }));

  const barChartData = {
    labels: ['Receitas', 'Despesas', 'Lucro'],
    datasets: [{
      data: [
        Number(summary?.totalIncome || 0),
        Number(summary?.totalExpense || 0),
        Number(summary?.balance || 0),
      ],
    }],
  };

  if (isLoading && !summary && !transactions && !metrics) {
    return <LoadingSpinner fullScreen text="Carregando dashboard..." />;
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
        <Text style={styles.welcomeText}>Olá! 👋</Text>
        <Text style={styles.subtitle}>Veja como estão suas finanças</Text>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <SummaryCard
          title="Receitas"
          amount={summary?.totalIncome || 0}
          change={metrics?.revenueGrowth}
          changeType={metrics?.revenueGrowth && metrics.revenueGrowth > 0 ? 'increase' : 'decrease'}
          icon="📈"
          color={COLORS.success}
        />
        <SummaryCard
          title="Despesas"
          amount={summary?.totalExpense || 0}
          change={metrics?.expenseGrowth}
          changeType={metrics?.expenseGrowth && metrics.expenseGrowth > 0 ? 'increase' : 'decrease'}
          icon="📉"
          color={COLORS.error}
        />
      </View>

      <View style={styles.summaryContainer}>
        <SummaryCard
          title="Saldo do Mês"
          amount={summary?.balance || 0}
          icon="💰"
          color={COLORS.primary}
        />
        <SummaryCard
          title="Margem de Lucro"
          amount={metrics?.profitMargin || 0}
          change={metrics?.profitMargin}
          changeType={(metrics?.profitMargin && metrics.profitMargin > 0) ? 'increase' : (metrics?.profitMargin && metrics.profitMargin < 0) ? 'decrease' : 'neutral'}
          icon="📊"
          color={COLORS.secondary}
        />
      </View>

      {/* Quick Actions */}
      <QuickActions />

      {/* Charts */}
      {(pieChartData.length > 0 || barChartData.datasets[0].data.some(v => v > 0)) && (
        <View style={styles.chartsContainer}>
          {barChartData.datasets[0].data.some(v => v > 0) && (
            <Card style={styles.chartCard}>
              <Text style={styles.chartTitle}>Resumo Mensal</Text>
              <BarChart
                data={barChartData}
                width={chartDimensions.width}
                height={chartDimensions.height}
              />
            </Card>
          )}

          {pieChartData.length > 0 && (
            <Card style={styles.chartCard}>
              <Text style={styles.chartTitle}>Categorias de Despesa</Text>
              <PieChart
                data={pieChartData}
                width={chartDimensions.width}
                height={chartDimensions.height + 20}
              />
            </Card>
          )}
        </View>
      )}

      {/* Recent Transactions */}
      <RecentTransactions
        transactions={Array.isArray(transactions) ? transactions : []}
        onSeeAll={handleSeeAllTransactions}
      />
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
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    marginBottom: getSpacing(1.5),
    alignItems: isTablet() ? 'center' : 'flex-start',
  },
  welcomeText: {
    fontSize: responsive.fontSize.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
    textAlign: isTablet() ? 'center' : 'left',
  },
  subtitle: {
    fontSize: responsive.fontSize.md,
    color: COLORS.textSecondary,
    textAlign: isTablet() ? 'center' : 'left',
  },
  summaryContainer: {
    flexDirection: isTablet() ? 'row' : 'column',
    marginBottom: getSpacing(1),
    gap: getSpacing(0.5),
    justifyContent: isTablet() ? 'space-between' : 'flex-start',
  },
  chartsContainer: {
    marginBottom: getSpacing(1.5),
    flexDirection: isTablet() ? 'row' : 'column',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: getSpacing(1),
  },
  chartCard: {
    padding: getSpacing(1),
    marginBottom: getSpacing(1),
    alignItems: 'center',
    width: isTablet() ? '48%' : '100%',
  },
  chartTitle: {
    fontSize: responsive.fontSize.lg,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(1),
    alignSelf: 'flex-start',
  },
});