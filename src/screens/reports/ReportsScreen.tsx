import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

import { PieChart } from '@/components/charts/PieChart';
import { BarChart } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';

import { useGetTransactionSummaryQuery } from '@/store/api/transactionApi';
import { useGetFinancialMetricsQuery } from '@/store/api/insightsApi';
import { useGetExpenseCategoriesQuery } from '@/store/api/insightsApi';

import { formatCurrency, formatDate } from '@/utils/formatters';
import { COLORS, SIZES, SPACING } from '@/utils/constants';

export const ReportsScreen: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('current');
  const [reportType, setReportType] = useState<'overview' | 'expenses' | 'income'>('overview');

  const currentDate = new Date();
  const currentMonth = currentDate.toISOString().slice(0, 7);
  const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
  const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0];

  const {
    data: summary,
    isLoading: summaryLoading,
  } = useGetTransactionSummaryQuery({ startDate, endDate });

  const {
    data: metrics,
    isLoading: metricsLoading,
  } = useGetFinancialMetricsQuery({ period: currentMonth });

  const {
    data: expenseCategories,
    isLoading: categoriesLoading,
  } = useGetExpenseCategoriesQuery({ period: currentMonth });

  const isLoading = summaryLoading || metricsLoading || categoriesLoading;

  // Prepare data for charts
  const pieChartData = expenseCategories?.slice(0, 5).map((category, index) => ({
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
  })) || [];

  const barChartData = {
    labels: ['Receitas', 'Despesas', 'Lucro'],
    datasets: [{
      data: [
        summary?.totalIncome || 0,
        summary?.totalExpense || 0,
        summary?.balance || 0,
      ],
    }],
  };

  // Mock data for line chart (last 6 months)
  const lineChartData = {
    labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'],
    datasets: [{
      data: [5000, 6200, 5800, 7500, 8200, 9100],
      color: (opacity = 1) => `rgba(46, 125, 50, ${opacity})`,
      strokeWidth: 3,
    }],
  };

  const PeriodSelector = () => (
    <View style={styles.periodSelector}>
      {[
        { key: 'current', label: 'Este Mês' },
        { key: 'last', label: 'Último Mês' },
        { key: 'quarter', label: 'Trimestre' },
        { key: 'year', label: 'Ano' },
      ].map((period) => (
        <TouchableOpacity
          key={period.key}
          style={[
            styles.periodChip,
            selectedPeriod === period.key && styles.periodChipSelected,
          ]}
          onPress={() => setSelectedPeriod(period.key)}
        >
          <Text style={[
            styles.periodText,
            selectedPeriod === period.key && styles.periodTextSelected,
          ]}>
            {period.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const ReportTypeSelector = () => (
    <View style={styles.reportTypeSelector}>
      {[
        { key: 'overview', label: 'Visão Geral' },
        { key: 'expenses', label: 'Despesas' },
        { key: 'income', label: 'Receitas' },
      ].map((type) => (
        <TouchableOpacity
          key={type.key}
          style={[
            styles.reportTypeChip,
            reportType === type.key && styles.reportTypeChipSelected,
          ]}
          onPress={() => setReportType(type.key as any)}
        >
          <Text style={[
            styles.reportTypeText,
            reportType === type.key && styles.reportTypeTextSelected,
          ]}>
            {type.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const SummarySection = () => (
    <View style={styles.summarySection}>
      <Card style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Resumo Financeiro</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Receitas</Text>
          <Text style={[styles.summaryValue, { color: COLORS.success }]}>
            {formatCurrency(summary?.totalIncome || 0)}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Despesas</Text>
          <Text style={[styles.summaryValue, { color: COLORS.error }]}>
            {formatCurrency(summary?.totalExpense || 0)}
          </Text>
        </View>
        <View style={[styles.summaryRow, styles.summaryRowBorder]}>
          <Text style={styles.summaryLabel}>Saldo</Text>
          <Text style={[
            styles.summaryValue,
            { color: (summary?.balance || 0) >= 0 ? COLORS.success : COLORS.error }
          ]}>
            {formatCurrency(summary?.balance || 0)}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Margem de Lucro</Text>
          <Text style={styles.summaryValue}>
            {metrics?.profitMargin?.toFixed(1) || 0}%
          </Text>
        </View>
      </Card>
    </View>
  );

  const ChartsSection = () => (
    <View style={styles.chartsSection}>
      {reportType === 'overview' && (
        <>
          {barChartData.datasets[0].data.some(v => v > 0) && (
            <Card style={styles.chartCard}>
              <Text style={styles.chartTitle}>Resumo Mensal</Text>
              <BarChart data={barChartData} height={200} />
            </Card>
          )}
          
          <Card style={styles.chartCard}>
            <Text style={styles.chartTitle}>Tendência de Receitas</Text>
            <LineChart data={lineChartData} height={200} />
          </Card>
        </>
      )}

      {reportType === 'expenses' && pieChartData.length > 0 && (
        <Card style={styles.chartCard}>
          <Text style={styles.chartTitle}>Categorias de Despesa</Text>
          <PieChart data={pieChartData} height={250} />
        </Card>
      )}

      {reportType === 'income' && (
        <Card style={styles.chartCard}>
          <Text style={styles.chartTitle}>Evolução de Receitas</Text>
          <LineChart data={lineChartData} height={250} />
        </Card>
      )}
    </View>
  );

  if (isLoading) {
    return <LoadingSpinner fullScreen text="Carregando relatórios..." />;
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <Text style={styles.title}>Relatórios Financeiros</Text>
        
        <PeriodSelector />
        <ReportTypeSelector />
        
        <SummarySection />
        <ChartsSection />

        <View style={styles.exportSection}>
          <Button
            title="Exportar Relatório (PDF)"
            onPress={() => {
              // TODO: Implement PDF export
              console.log('Exportar PDF');
            }}
            style={styles.exportButton}
          />
          <Button
            title="Compartilhar Relatório"
            onPress={() => {
              // TODO: Implement sharing
              console.log('Compartilhar');
            }}
            variant="outline"
            style={styles.exportButton}
          />
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  periodSelector: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  periodChip: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  periodChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  periodText: {
    fontSize: SIZES.small,
    color: COLORS.text,
    fontWeight: '500',
  },
  periodTextSelected: {
    color: COLORS.background,
  },
  reportTypeSelector: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  reportTypeChip: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  reportTypeChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  reportTypeText: {
    fontSize: SIZES.medium,
    color: COLORS.text,
    fontWeight: '600',
  },
  reportTypeTextSelected: {
    color: COLORS.background,
  },
  summarySection: {
    marginBottom: SPACING.lg,
  },
  summaryCard: {
    padding: SPACING.lg,
  },
  summaryTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  summaryRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  summaryLabel: {
    fontSize: SIZES.medium,
    color: COLORS.textSecondary,
  },
  summaryValue: {
    fontSize: SIZES.medium,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  chartsSection: {
    marginBottom: SPACING.lg,
  },
  chartCard: {
    padding: SPACING.md,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
    alignSelf: 'flex-start',
  },
  exportSection: {
    gap: SPACING.sm,
  },
  exportButton: {
    marginBottom: SPACING.sm,
  },
});