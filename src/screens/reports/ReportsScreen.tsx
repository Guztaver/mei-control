import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  RefreshControl,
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
import { useGetTransactionsQuery } from '@/store/api/transactionApi';
import { useGetInvoicesQuery } from '@/store/api/invoiceApi';
import { useGetTaxSummaryQuery } from '@/store/api/taxApi';

import { formatCurrency, formatDate } from '@/utils/formatters';
import { COLORS, SIZES, SPACING } from '@/utils/constants';

export const ReportsScreen: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('current');
  const [reportType, setReportType] = useState<'overview' | 'transactions' | 'invoices' | 'taxes'>('overview');
  const [refreshing, setRefreshing] = useState(false);

  const currentDate = new Date();
  const currentMonth = currentDate.toISOString().slice(0, 7);
  const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
  const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0];

  const {
    data: summary,
    isLoading: summaryLoading,
    refetch: refetchSummary,
  } = useGetTransactionSummaryQuery({ startDate, endDate });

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

  const {
    data: transactions,
    refetch: refetchTransactions,
  } = useGetTransactionsQuery({ startDate, endDate });

  const {
    data: invoices,
    refetch: refetchInvoices,
  } = useGetInvoicesQuery({ startDate, endDate });

  const {
    data: taxSummary,
    refetch: refetchTaxSummary,
  } = useGetTaxSummaryQuery({ year: currentDate.getFullYear().toString() });

  const isLoading = summaryLoading || metricsLoading || categoriesLoading;

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetchSummary(),
      refetchMetrics(),
      refetchCategories(),
      refetchTransactions(),
      refetchInvoices(),
      refetchTaxSummary(),
    ]);
    setRefreshing(false);
  };

  const handleExportReport = async () => {
    try {
      const reportData = generateReportData();
      const reportText = formatReportForExport(reportData);
      
      await Share.share({
        message: reportText,
        title: `Relatório Financeiro - ${formatDate(new Date())}`,
      });
    } catch (error) {
      Alert.alert('Erro', 'Falha ao exportar relatório');
    }
  };

  const generateReportData = () => {
    return {
      period: selectedPeriod,
      dateRange: { startDate, endDate },
      transactions: transactions || [],
      invoices: invoices || [],
      taxSummary,
      summary,
      metrics,
      expenseCategories: expenseCategories || [],
    };
  };

  const formatReportForExport = (data: any) => {
    const { period, dateRange, summary, metrics, taxSummary } = data;
    const periodLabels = {
      current: 'Mês Atual',
      last: 'Último Mês',
      quarter: 'Trimestre',
      year: 'Ano',
    };

    return `
RELATÓRIO FINANCEIRO - ${periodLabels[period as keyof typeof periodLabels]}
Período: ${formatDate(new Date(dateRange.startDate))} a ${formatDate(new Date(dateRange.endDate))}

RESUMO FINANCEIRO
----------------
Receita Total: ${formatCurrency(summary?.totalIncome || 0)}
Despesa Total: ${formatCurrency(summary?.totalExpense || 0)}
Saldo Líquido: ${formatCurrency(summary?.balance || 0)}
Margem de Lucro: ${metrics?.profitMargin?.toFixed(1) || 0}%

CATEGORIAS DE DESPESA
---------------------
${(expenseCategories || []).map((cat: any) => 
  `${cat.name}: ${formatCurrency(cat.amount)}`
).join('\n')}

IMPOSTOS
--------
Total Pago: ${formatCurrency(taxSummary?.totalPaid || 0)}
Total Pendente: ${formatCurrency(taxSummary?.totalPending || 0)}
Total em Atraso: ${formatCurrency(taxSummary?.totalOverdue || 0)}

Gerado em: ${formatDate(new Date())}
    `.trim();
  };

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
          { key: 'transactions', label: 'Transações' },
          { key: 'invoices', label: 'Notas Fiscais' },
          { key: 'taxes', label: 'Impostos' },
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

      {reportType === 'transactions' && (
        <>
          {pieChartData.length > 0 && (
            <Card style={styles.chartCard}>
              <Text style={styles.chartTitle}>Categorias de Despesa</Text>
              <PieChart data={pieChartData} height={250} />
            </Card>
          )}
          
          <Card style={styles.chartCard}>
            <Text style={styles.chartTitle}>Evolução de Receitas</Text>
            <LineChart data={lineChartData} height={250} />
          </Card>
        </>
      )}

      {reportType === 'invoices' && (
        <Card style={styles.chartCard}>
          <Text style={styles.chartTitle}>Resumo de Notas Fiscais</Text>
          <BarChart data={barChartData} height={250} />
        </Card>
      )}

      {reportType === 'taxes' && taxSummary && (
        <Card style={styles.chartCard}>
          <Text style={styles.chartTitle}>Resumo de Impostos</Text>
          <View style={styles.taxSummary}>
            <View style={styles.taxRow}>
              <Text style={styles.taxLabel}>Total Pago:</Text>
              <Text style={styles.taxValue}>{formatCurrency(taxSummary.totalPaid)}</Text>
            </View>
            <View style={styles.taxRow}>
              <Text style={styles.taxLabel}>Total Pendente:</Text>
              <Text style={styles.taxValue}>{formatCurrency(taxSummary.totalPending)}</Text>
            </View>
            <View style={styles.taxRow}>
              <Text style={styles.taxLabel}>Total em Atraso:</Text>
              <Text style={styles.taxValue}>{formatCurrency(taxSummary.totalOverdue)}</Text>
            </View>
          </View>
        </Card>
      )}
    </View>
  );

  if (isLoading) {
    return <LoadingSpinner fullScreen text="Carregando relatórios..." />;
  }

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <View style={styles.content}>
        <Text style={styles.title}>Relatórios Financeiros</Text>
        
        <PeriodSelector />
        <ReportTypeSelector />
        
        <SummarySection />
        <ChartsSection />

        <View style={styles.exportSection}>
          <Button
            title="Exportar Relatório"
            onPress={handleExportReport}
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
  taxSummary: {
    paddingVertical: SPACING.md,
  },
  taxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  taxLabel: {
    fontSize: SIZES.medium,
    color: COLORS.textSecondary,
  },
  taxValue: {
    fontSize: SIZES.medium,
    fontWeight: 'bold',
    color: COLORS.text,
  },
});