import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainTabParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

import { useGetTransactionsQuery } from '@/store/api/transactionApi';
import { useGetPixTransactionsQuery } from '@/store/api/pixApi';
import { useGetNFEsQuery } from '@/store/api/nfeApi';

import { COLORS, SPACING, TRANSACTION_CATEGORIES } from '@/utils/constants';
import { formatDate } from '@/utils/formatters';
import { getSpacing, isTablet } from '@/utils/responsive';
import ExportService, { ExportFormat, ExportType, ExportOptions } from '@/services/exportService';

type Props = NativeStackScreenProps<any, any>;

export const ExportScreen: React.FC<Props> = ({ navigation }) => {
  const [exportType, setExportType] = useState<ExportType>('financial_report');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');
  const [isExporting, setIsExporting] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  
  const [options, setOptions] = useState<ExportOptions>({
    format: 'pdf',
    type: 'financial_report',
    includeCharts: true,
    includeSummary: true,
    filters: {},
  });

  const { data: transactions } = useGetTransactionsQuery({});
  const { data: pixTransactions } = useGetPixTransactionsQuery({});
  const { data: nfes } = useGetNFEsQuery({});

  const exportService = ExportService.getInstance();

  const handleExport = async () => {
    setIsExporting(true);
    
    try {
      const result = await exportService.exportData(
        {
          transactions: transactions || [],
          pixTransactions: pixTransactions || [],
          nfes: nfes || [],
        },
        {
          ...options,
          format: exportFormat,
          type: exportType,
        }
      );

      if (result.success) {
        Alert.alert(
          'Exportação Concluída',
          `Arquivo "${result.fileName}" foi salvo em:\n${result.filePath}`,
          [
            { text: 'OK', onPress: () => navigation.goBack() },
            { text: 'Compartilhar', onPress: () => handleShare(result.filePath!) }
          ]
        );
      } else {
        Alert.alert('Erro na Exportação', result.error || 'Ocorreu um erro ao exportar os dados.');
      }
    } catch (error) {
      Alert.alert('Erro', 'Ocorreu um erro inesperado durante a exportação.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async (filePath: string) => {
    // In a real app, you would use Share API to share the file
    Alert.alert('Compartilhar', 'Funcionalidade de compartilhamento seria implementada aqui.');
  };

  const getExportTypeDescription = (type: ExportType): string => {
    switch (type) {
      case 'transactions':
        return 'Exporte todas as suas transações financeiras';
      case 'pix':
        return 'Exporte o histórico de transações PIX';
      case 'nfe':
        return 'Exporte as notas fiscais eletrônicas emitidas';
      case 'financial_report':
        return 'Relatório completo com resumo financeiro e detalhes';
      case 'tax_report':
        return 'Relatório focado em informações tributárias';
      default:
        return '';
    }
  };

  const getFormatDescription = (format: ExportFormat): string => {
    switch (format) {
      case 'pdf':
        return 'Formato ideal para impressão e apresentações';
      case 'excel':
        return 'Permite edição e análise avançada dos dados';
      case 'csv':
        return 'Formato universal, compatível com planilhas';
      default:
        return '';
    }
  };

  const getFormatIcon = (format: ExportFormat): string => {
    switch (format) {
      case 'pdf': return 'picture-as-pdf';
      case 'excel': return 'insert-chart';
      case 'csv': return 'description';
      default: return 'download';
    }
  };

  const getTypeIcon = (type: ExportType): string => {
    switch (type) {
      case 'transactions': return 'receipt';
      case 'pix': return 'payment';
      case 'nfe': return 'description';
      case 'financial_report': return 'assessment';
      case 'tax_report': return 'account-balance-wallet';
      default: return 'download';
    }
  };

  if (isExporting) {
    return <LoadingSpinner fullScreen text="Exportando dados..." />;
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Exportar Dados</Text>
        <Text style={styles.subtitle}>Escolha o tipo e formato de exportação</Text>
      </View>

      {/* Export Type Selection */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Tipo de Exportação</Text>
        <View style={styles.optionsContainer}>
          {[
            { key: 'financial_report' as ExportType, label: 'Relatório Financeiro' },
            { key: 'transactions' as ExportType, label: 'Transações' },
            { key: 'pix' as ExportType, label: 'Transações PIX' },
            { key: 'nfe' as ExportType, label: 'Notas Fiscais' },
            { key: 'tax_report' as ExportType, label: 'Relatório Tributário' },
          ].map((type) => (
            <TouchableOpacity
              key={type.key}
              style={[
                styles.optionButton,
                exportType === type.key && styles.optionButtonSelected,
              ]}
              onPress={() => setExportType(type.key)}
            >
              <MaterialIcons 
                name={getTypeIcon(type.key) as any} 
                size={20} 
                color={exportType === type.key ? COLORS.primary : COLORS.textSecondary} 
              />
              <View style={styles.optionContent}>
                <Text style={[
                  styles.optionTitle,
                  exportType === type.key && styles.optionTitleSelected,
                ]}>
                  {type.label}
                </Text>
                <Text style={styles.optionDescription}>
                  {getExportTypeDescription(type.key)}
                </Text>
              </View>
              {exportType === type.key && (
                <MaterialIcons name="check-circle" size={24} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {/* Format Selection */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Formato do Arquivo</Text>
        <View style={styles.formatContainer}>
          {[
            { key: 'pdf' as ExportFormat, label: 'PDF' },
            { key: 'excel' as ExportFormat, label: 'Excel' },
            { key: 'csv' as ExportFormat, label: 'CSV' },
          ].map((format) => (
            <TouchableOpacity
              key={format.key}
              style={[
                styles.formatButton,
                exportFormat === format.key && styles.formatButtonSelected,
              ]}
              onPress={() => setExportFormat(format.key)}
            >
              <MaterialIcons 
                name={getFormatIcon(format.key) as any} 
                size={24} 
                color={exportFormat === format.key ? COLORS.primary : COLORS.textSecondary} 
              />
              <Text style={[
                styles.formatLabel,
                exportFormat === format.key && styles.formatLabelSelected,
              ]}>
                {format.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.formatDescription}>
          {getFormatDescription(exportFormat)}
        </Text>
      </Card>

      {/* Date Range */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Período dos Dados</Text>
        <View style={styles.dateContainer}>
          <Input
            label="Data Inicial"
            value={options.startDate || ''}
            onChangeText={(value) => setOptions(prev => ({ ...prev, startDate: value }))}
            placeholder="DD/MM/AAAA"
          />
          <Input
            label="Data Final"
            value={options.endDate || ''}
            onChangeText={(value) => setOptions(prev => ({ ...prev, endDate: value }))}
            placeholder="DD/MM/AAAA"
          />
        </View>
      </Card>

      {/* Advanced Options */}
      <Card style={styles.card}>
        <TouchableOpacity
          style={styles.advancedHeader}
          onPress={() => setShowAdvancedOptions(!showAdvancedOptions)}
        >
          <Text style={styles.cardTitle}>Opções Avançadas</Text>
          <MaterialIcons 
            name={showAdvancedOptions ? 'expand-less' : 'expand-more'} 
            size={24} 
            color={COLORS.textSecondary} 
          />
        </TouchableOpacity>

        {showAdvancedOptions && (
          <View style={styles.advancedContent}>
            <View style={styles.switchContainer}>
              <Text style={styles.switchLabel}>Incluir Gráficos</Text>
              <Switch
                value={options.includeCharts || false}
                onValueChange={(value) => setOptions(prev => ({ ...prev, includeCharts: value }))}
              />
            </View>
            <View style={styles.switchContainer}>
              <Text style={styles.switchLabel}>Incluir Resumo</Text>
              <Switch
                value={options.includeSummary || false}
                onValueChange={(value) => setOptions(prev => ({ ...prev, includeSummary: value }))}
              />
            </View>
          </View>
        )}
      </Card>

      {/* Data Summary */}
      <Card style={styles.summaryCard}>
        <Text style={styles.cardTitle}>Resumo dos Dados</Text>
        <View style={styles.summaryContent}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Transações:</Text>
            <Text style={styles.summaryValue}>{transactions?.length || 0}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Transações PIX:</Text>
            <Text style={styles.summaryValue}>{pixTransactions?.length || 0}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Notas Fiscais:</Text>
            <Text style={styles.summaryValue}>{nfes?.length || 0}</Text>
          </View>
        </View>
      </Card>

      {/* Export Button */}
      <View style={styles.buttonContainer}>
        <Button
          title="Exportar Dados"
          onPress={handleExport}
          icon={<MaterialIcons name="file-download" size={20} color={COLORS.background} />}
          style={styles.exportButton}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    padding: getSpacing(1.5),
    alignItems: 'center',
  },
  title: {
    fontSize: isTablet() ? 28 : 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  subtitle: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
  },
  card: {
    marginHorizontal: getSpacing(1),
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
  },
  cardTitle: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(1),
  },
  optionsContainer: {
    gap: getSpacing(0.75),
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: getSpacing(1),
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    gap: getSpacing(1),
  },
  optionButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#F0F8FF',
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  optionTitleSelected: {
    color: COLORS.primary,
  },
  optionDescription: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
  },
  formatContainer: {
    flexDirection: 'row',
    gap: getSpacing(1),
    marginBottom: getSpacing(1),
  },
  formatButton: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    padding: getSpacing(1),
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    gap: getSpacing(0.5),
  },
  formatButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#F0F8FF',
  },
  formatLabel: {
    fontSize: isTablet() ? 14 : 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  formatLabelSelected: {
    color: COLORS.primary,
  },
  formatDescription: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  dateContainer: {
    gap: getSpacing(1),
  },
  advancedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  advancedContent: {
    gap: getSpacing(1),
    marginTop: getSpacing(1),
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: getSpacing(0.5),
  },
  switchLabel: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.text,
  },
  summaryCard: {
    backgroundColor: '#F8F9FA',
  },
  summaryContent: {
    gap: getSpacing(0.75),
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
  },
  summaryValue: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  buttonContainer: {
    paddingHorizontal: getSpacing(1),
    paddingBottom: getSpacing(2),
  },
  exportButton: {
    width: '100%',
  },
});