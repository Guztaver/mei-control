import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '@/navigation/types';

import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { PieChart } from '@/components/charts/PieChart';
import { BarChart } from '@/components/charts/BarChart';

import { useGetBudgetsQuery, useGetGoalsQuery, useGetBudgetAnalyticsQuery } from '@/store/api/budgetApi';
import { formatCurrency } from '@/utils/formatters';
import { COLORS, SPACING } from '@/utils/constants';
import { responsive, getSpacing, chartDimensions } from '@/utils/responsive';

import { Budget, FinancialGoal, BudgetAnalytics, BudgetCategory } from '@/types/budget';

type BudgetPlanningNavigationProp = BottomTabNavigationProp<MainTabParamList, 'Dashboard'>;

export const BudgetPlanningScreen: React.FC = () => {
  const navigation = useNavigation<BudgetPlanningNavigationProp>();
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'budgets' | 'goals'>('budgets');

  // Get current date for filtering
  const currentMonth = new Date().toISOString().slice(0, 7);

  // API queries
  const {
    data: budgets,
    isLoading: budgetsLoading,
    refetch: refetchBudgets,
  } = useGetBudgetsQuery({ period: currentMonth, isActive: true });

  const {
    data: goals,
    isLoading: goalsLoading,
    refetch: refetchGoals,
  } = useGetGoalsQuery({ isActive: true });

  const {
    data: analytics,
    isLoading: analyticsLoading,
    refetch: refetchAnalytics,
  } = useGetBudgetAnalyticsQuery({ period: currentMonth });

  const isLoading = budgetsLoading || goalsLoading || analyticsLoading;

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetchBudgets(),
      refetchGoals(),
      refetchAnalytics(),
    ]);
    setRefreshing(false);
  };

  const handleCreateBudget = () => {
    // Navigate to create budget screen
    Alert.alert('Criar Orçamento', 'Funcionalidade em desenvolvimento');
  };

  const handleCreateGoal = () => {
    // Navigate to create goal screen
    Alert.alert('Criar Meta', 'Funcionalidade em desenvolvimento');
  };

  const handleBudgetPress = (budget: Budget) => {
    Alert.alert(
      budget.name,
      `Alocado: ${formatCurrency(budget.allocatedAmount)}\\nGasto: ${formatCurrency(budget.spentAmount)}\\nRestante: ${formatCurrency(budget.allocatedAmount - budget.spentAmount)}`
    );
  };

  const handleGoalPress = (goal: FinancialGoal) => {
    const progress = (goal.currentAmount / goal.targetAmount) * 100;
    Alert.alert(
      goal.name,
      `Progresso: ${progress.toFixed(1)}%\\nAtual: ${formatCurrency(goal.currentAmount)}\\nMeta: ${formatCurrency(goal.targetAmount)}\\nData: ${new Date(goal.targetDate).toLocaleDateString('pt-BR')}`
    );
  };

  // Prepare data for charts
  const budgetChartData = (budgets || []).map((budget, index) => ({
    name: budget.name,
    population: Math.round(budget.spentAmount),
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

  const goalProgressData = {
    labels: (goals || []).map(g => g.name),
    datasets: [{
      data: (goals || []).map(g => (g.currentAmount / g.targetAmount) * 100),
    }],
  };

  if (isLoading && !budgets && !goals && !analytics) {
    return <LoadingSpinner fullScreen text="Carregando planejamento..." />;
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
        <Text style={styles.title}>Planejamento Financeiro</Text>
        <Text style={styles.subtitle}>Gerencie orçamentos e metas</Text>
      </View>

      {/* Summary Cards */}
      {analytics && (
        <View style={styles.summaryContainer}>
          <Card style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Total Orçado</Text>
            <Text style={styles.summaryValue}>{formatCurrency(analytics.totalBudgeted)}</Text>
          </Card>
          <Card style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Total Gasto</Text>
            <Text style={styles.summaryValue}>{formatCurrency(analytics.totalSpent)}</Text>
          </Card>
          <Card style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Taxa de Economia</Text>
            <Text style={styles.summaryValue}>{analytics.savingsRate.toFixed(1)}%</Text>
          </Card>
        </View>
      )}

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'budgets' && styles.activeTab]}
          onPress={() => setActiveTab('budgets')}
        >
          <Text style={[styles.tabText, activeTab === 'budgets' && styles.activeTabText]}>
            Orçamentos ({budgets?.length || 0})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'goals' && styles.activeTab]}
          onPress={() => setActiveTab('goals')}
        >
          <Text style={[styles.tabText, activeTab === 'goals' && styles.activeTabText]}>
            Metas ({goals?.length || 0})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Budgets Tab */}
      {activeTab === 'budgets' && (
        <View style={styles.tabContent}>
          <View style={styles.actionContainer}>
            <Button
              title="Criar Orçamento"
              onPress={handleCreateBudget}
              variant="primary"
              size="small"
            />
          </View>

          {budgets && budgets.length > 0 ? (
            <View style={styles.budgetList}>
              {budgets.map((budget) => {
                const percentageUsed = (budget.spentAmount / budget.allocatedAmount) * 100;
                const status = percentageUsed > 90 ? 'danger' : percentageUsed > 70 ? 'warning' : 'success';
                
                return (
                  <Card key={budget.id} style={styles.budgetCard} onPress={() => handleBudgetPress(budget)}>
                    <View style={styles.budgetHeader}>
                      <Text style={styles.budgetName}>{budget.name}</Text>
                      <Text style={[styles.budgetStatus, styles[status]]}>
                        {percentageUsed.toFixed(1)}%
                      </Text>
                    </View>
                    <View style={styles.budgetDetails}>
                      <Text style={styles.budgetAmount}>
                        {formatCurrency(budget.spentAmount)} / {formatCurrency(budget.allocatedAmount)}
                      </Text>
                      <View style={styles.progressBar}>
                        <View 
                          style={[
                            styles.progressFill, 
                            { width: `${Math.min(percentageUsed, 100)}%` },
                            styles[`${status}Fill`]
                          ]} 
                        />
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          ) : (
            <Card style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Nenhum orçamento encontrado</Text>
              <Text style={styles.emptySubtitle}>Crie seu primeiro orçamento para começar</Text>
              <Button
                title="Criar Orçamento"
                onPress={handleCreateBudget}
                variant="primary"
                style={styles.emptyButton}
              />
            </Card>
          )}

          {/* Budget Chart */}
          {budgetChartData.length > 0 && (
            <Card style={styles.chartCard}>
              <Text style={styles.chartTitle}>Distribuição dos Orçamentos</Text>
              <PieChart
                data={budgetChartData}
                width={chartDimensions.width}
                height={chartDimensions.height + 20}
              />
            </Card>
          )}
        </View>
      )}

      {/* Goals Tab */}
      {activeTab === 'goals' && (
        <View style={styles.tabContent}>
          <View style={styles.actionContainer}>
            <Button
              title="Criar Meta"
              onPress={handleCreateGoal}
              variant="primary"
              size="small"
            />
          </View>

          {goals && goals.length > 0 ? (
            <View style={styles.goalList}>
              {goals.map((goal) => {
                const progress = (goal.currentAmount / goal.targetAmount) * 100;
                const daysLeft = Math.ceil((new Date(goal.targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                
                return (
                  <Card key={goal.id} style={styles.goalCard} onPress={() => handleGoalPress(goal)}>
                    <View style={styles.goalHeader}>
                      <Text style={styles.goalName}>{goal.name}</Text>
                      <View style={[styles.priorityBadge, styles[goal.priority]]}>
                        <Text style={styles.priorityText}>{goal.priority.toUpperCase()}</Text>
                      </View>
                    </View>
                    <View style={styles.goalDetails}>
                      <Text style={styles.goalProgress}>
                        {formatCurrency(goal.currentAmount)} / {formatCurrency(goal.targetAmount)}
                      </Text>
                      <Text style={styles.goalPercentage}>{progress.toFixed(1)}% completo</Text>
                      <Text style={styles.goalDeadline}>
                        {daysLeft > 0 ? `${daysLeft} dias restantes` : 'Vencido'}
                      </Text>
                      <View style={styles.progressBar}>
                        <View 
                          style={[
                            styles.progressFill, 
                            { width: `${Math.min(progress, 100)}%` },
                            styles.goalProgressFill
                          ]} 
                        />
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          ) : (
            <Card style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Nenhuma meta encontrada</Text>
              <Text style={styles.emptySubtitle}>Crie sua primeira meta para começar</Text>
              <Button
                title="Criar Meta"
                onPress={handleCreateGoal}
                variant="primary"
                style={styles.emptyButton}
              />
            </Card>
          )}

          {/* Goals Progress Chart */}
          {goals && goals.length > 0 && (
            <Card style={styles.chartCard}>
              <Text style={styles.chartTitle}>Progresso das Metas</Text>
              <BarChart
                data={goalProgressData}
                width={chartDimensions.width}
                height={chartDimensions.height}
              />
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
  summaryContainer: {
    flexDirection: 'row',
    marginBottom: getSpacing(1.5),
    gap: getSpacing(0.5),
  },
  summaryCard: {
    flex: 1,
    padding: getSpacing(1),
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: responsive.fontSize.sm,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.25),
  },
  summaryValue: {
    fontSize: responsive.fontSize.lg,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: getSpacing(1),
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
    fontSize: responsive.fontSize.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: COLORS.white,
  },
  tabContent: {
    flex: 1,
  },
  actionContainer: {
    marginBottom: getSpacing(1),
    alignItems: 'flex-end',
  },
  budgetList: {
    marginBottom: getSpacing(1.5),
  },
  budgetCard: {
    marginBottom: getSpacing(0.75),
    padding: getSpacing(1),
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: getSpacing(0.5),
  },
  budgetName: {
    fontSize: responsive.fontSize.lg,
    fontWeight: 'bold',
    color: COLORS.text,
    flex: 1,
  },
  budgetStatus: {
    fontSize: responsive.fontSize.sm,
    fontWeight: 'bold',
    paddingHorizontal: getSpacing(0.5),
    paddingVertical: getSpacing(0.25),
    borderRadius: 4,
  },
  success: {
    color: COLORS.success,
    backgroundColor: COLORS.success + '20',
  },
  warning: {
    color: COLORS.warning,
    backgroundColor: COLORS.warning + '20',
  },
  danger: {
    color: COLORS.error,
    backgroundColor: COLORS.error + '20',
  },
  budgetDetails: {
    gap: getSpacing(0.5),
  },
  budgetAmount: {
    fontSize: responsive.fontSize.md,
    color: COLORS.textSecondary,
  },
  progressBar: {
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  successFill: {
    backgroundColor: COLORS.success,
  },
  warningFill: {
    backgroundColor: COLORS.warning,
  },
  dangerFill: {
    backgroundColor: COLORS.error,
  },
  goalList: {
    marginBottom: getSpacing(1.5),
  },
  goalCard: {
    marginBottom: getSpacing(0.75),
    padding: getSpacing(1),
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: getSpacing(0.5),
  },
  goalName: {
    fontSize: responsive.fontSize.lg,
    fontWeight: 'bold',
    color: COLORS.text,
    flex: 1,
  },
  priorityBadge: {
    paddingHorizontal: getSpacing(0.5),
    paddingVertical: getSpacing(0.25),
    borderRadius: 4,
  },
  high: {
    backgroundColor: COLORS.error + '20',
  },
  medium: {
    backgroundColor: COLORS.warning + '20',
  },
  low: {
    backgroundColor: COLORS.info + '20',
  },
  priorityText: {
    fontSize: responsive.fontSize.xs,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  goalDetails: {
    gap: getSpacing(0.5),
  },
  goalProgress: {
    fontSize: responsive.fontSize.md,
    color: COLORS.textSecondary,
  },
  goalPercentage: {
    fontSize: responsive.fontSize.sm,
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  goalDeadline: {
    fontSize: responsive.fontSize.sm,
    color: COLORS.textSecondary,
  },
  goalProgressFill: {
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
    marginBottom: getSpacing(1.5),
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: getSpacing(1),
  },
  chartCard: {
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
});