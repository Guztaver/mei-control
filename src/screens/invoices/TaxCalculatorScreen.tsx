import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Linking,
  Share,
} from 'react-native';
import { COLORS, SPACING } from '@/utils/constants';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { useCreateTaxCalculationMutation, useGenerateDasPaymentMutation } from '@/store/api/taxApi';

interface TaxCalculation {
  dasValue: number;
  inssValue: number;
  issValue: number;
  icmsValue: number;
  totalRevenue: number;
  month: string;
  year: string;
  dueDate: string;
  barcode?: string;
  paymentLink?: string;
  status?: 'pending' | 'paid' | 'overdue';
}

const TAX_RATES = {
  COMERCIO: {
    inss: 0.05,
    icms: 0.01,
    total: 0.06,
  },
  INDUSTRIA: {
    inss: 0.05,
    icms: 0.01,
    total: 0.06,
  },
  SERVICOS: {
    inss: 0.05,
    iss: 0.05,
    total: 0.10,
  },
  COMERCIO_SERVICOS: {
    inss: 0.05,
    icms: 0.0055,
    iss: 0.025,
    total: 0.0805,
  },
};

export const TaxCalculatorScreen: React.FC = () => {
  const [revenue, setRevenue] = useState('');
  const [businessType, setBusinessType] = useState('COMERCIO');
  const [month, setMonth] = useState(new Date().getMonth().toString());
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [calculation, setCalculation] = useState<TaxCalculation | null>(null);
  
  const [createTaxCalculation] = useCreateTaxCalculationMutation();
  const [generateDasPayment] = useGenerateDasPaymentMutation();

  const calculateTaxes = () => {
    const revenueValue = parseFloat(revenue);
    
    if (isNaN(revenueValue) || revenueValue <= 0) {
      Alert.alert('Erro', 'Por favor, insira um valor de faturamento válido.');
      return;
    }

    const rates = TAX_RATES[businessType as keyof typeof TAX_RATES];
    const dasValue = revenueValue * rates.total;
    const inssValue = revenueValue * rates.inss;
    const issValue = 'iss' in rates ? revenueValue * rates.iss : 0;
    const icmsValue = 'icms' in rates ? revenueValue * rates.icms : 0;

    const dueDate = new Date(parseInt(year), parseInt(month), 20).toISOString().split('T')[0];
    
    setCalculation({
      dasValue,
      inssValue,
      issValue,
      icmsValue,
      totalRevenue: revenueValue,
      month,
      year,
      dueDate,
      status: 'pending',
    });
  };

  const saveCalculation = async () => {
    if (!calculation) return;
    
    try {
      const period = `${calculation.year}-${calculation.month.padStart(2, '0')}`;
      await createTaxCalculation({
        period,
        totalRevenue: calculation.totalRevenue,
        businessType: businessType as any,
        dasAmount: calculation.dasValue,
        inssValue: calculation.inssValue,
        issValue: calculation.issValue,
        icmsValue: calculation.icmsValue,
        dueDate: calculation.dueDate,
      }).unwrap();
      
      Alert.alert('Sucesso', 'Cálculo salvo com sucesso!');
    } catch (error) {
      Alert.alert('Erro', 'Falha ao salvar cálculo. Tente novamente.');
    }
  };

  const generatePayment = async () => {
    if (!calculation) return;
    
    try {
      const result = await generateDasPayment('temp-id').unwrap();
      setCalculation({
        ...calculation,
        barcode: result.barcode,
        paymentLink: result.paymentLink,
      });
      
      Alert.alert('Sucesso', 'Boleto DAS gerado com sucesso!');
    } catch (error) {
      Alert.alert('Erro', 'Falha ao gerar boleto. Tente novamente.');
    }
  };

  const sharePayment = async () => {
    if (!calculation?.paymentLink) return;
    
    try {
      await Share.share({
        message: `Pague seu DAS - ${formatCurrency(calculation.dasValue)}\n${calculation.paymentLink}`,
        title: 'Pagamento DAS',
      });
    } catch (error) {
      Alert.alert('Erro', 'Falha ao compartilhar link de pagamento.');
    }
  };

  const openPaymentLink = () => {
    if (!calculation?.paymentLink) return;
    
    Linking.openURL(calculation.paymentLink).catch(() => {
      Alert.alert('Erro', 'Não foi possível abrir o link de pagamento.');
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getMonthName = (monthIndex: string) => {
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return months[parseInt(monthIndex)];
  };

  const businessTypes = [
    { key: 'COMERCIO', label: 'Comércio' },
    { key: 'INDUSTRIA', label: 'Indústria' },
    { key: 'SERVICOS', label: 'Serviços' },
    { key: 'COMERCIO_SERVICOS', label: 'Comércio e Serviços' },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Calculadora DAS</Text>
      <Text style={styles.subtitle}>Calcule seus impostos MEI</Text>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Informações do Período</Text>
        
        <Input
          label="Faturamento Mensal (R$)"
          value={revenue}
          onChangeText={setRevenue}
          placeholder="0,00"
          keyboardType="numeric"
        />

        <Text style={styles.label}>Tipo de Atividade</Text>
        <View style={styles.businessTypes}>
          {businessTypes.map((type) => (
            <TouchableOpacity
              key={type.key}
              style={[
                styles.businessTypeButton,
                businessType === type.key && styles.businessTypeButtonSelected,
              ]}
              onPress={() => setBusinessType(type.key)}
            >
              <Text
                style={[
                  styles.businessTypeText,
                  businessType === type.key && styles.businessTypeTextSelected,
                ]}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.row}>
          <View style={styles.halfWidth}>
            <Input
              label="Mês"
              value={month}
              onChangeText={setMonth}
              placeholder="1-12"
              keyboardType="numeric"
            />
          </View>
          <View style={styles.halfWidth}>
            <Input
              label="Ano"
              value={year}
              onChangeText={setYear}
              placeholder="2024"
              keyboardType="numeric"
            />
          </View>
        </View>

        <Button
          title="Calcular Impostos"
          onPress={calculateTaxes}
          style={styles.calculateButton}
        />
      </Card>

      {calculation && (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Resultado do Cálculo</Text>
          
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Período:</Text>
            <Text style={styles.resultValue}>
              {getMonthName(calculation.month)} de {calculation.year}
            </Text>
          </View>

          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Faturamento:</Text>
            <Text style={styles.resultValue}>
              {formatCurrency(calculation.totalRevenue)}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>INSS (5%):</Text>
            <Text style={styles.resultValue}>
              {formatCurrency(calculation.inssValue)}
            </Text>
          </View>

          {calculation.issValue > 0 && (
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>ISS:</Text>
              <Text style={styles.resultValue}>
                {formatCurrency(calculation.issValue)}
              </Text>
            </View>
          )}

          {calculation.icmsValue > 0 && (
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>ICMS:</Text>
              <Text style={styles.resultValue}>
                {formatCurrency(calculation.icmsValue)}
              </Text>
            </View>
          )}

          <View style={styles.divider} />

          <View style={[styles.resultItem, styles.totalItem]}>
            <Text style={styles.totalLabel}>Valor DAS:</Text>
            <Text style={styles.totalValue}>
              {formatCurrency(calculation.dasValue)}
            </Text>
          </View>

          <View style={styles.alertBox}>
            <Text style={styles.alertText}>
              ⚠️ O pagamento do DAS deve ser feito até o dia 20 de cada mês.
            </Text>
          </View>

          <View style={styles.actionButtons}>
            <Button
              title="Salvar Cálculo"
              onPress={saveCalculation}
              style={styles.actionButton}
            />
            
            {!calculation.barcode && (
              <Button
                title="Gerar Boleto DAS"
                onPress={generatePayment}
                style={styles.actionButton}
              />
            )}
            
            {calculation.paymentLink && (
              <>
                <Button
                  title="Abrir Link de Pagamento"
                  onPress={openPaymentLink}
                  style={styles.actionButton}
                />
                <Button
                  title="Compartilhar"
                  onPress={sharePayment}
                  style={styles.actionButton}
                />
              </>
            )}
          </View>
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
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
    marginBottom: SPACING.xl,
  },
  card: {
    marginBottom: SPACING.lg,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  businessTypes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  businessTypeButton: {
    flex: 1,
    minWidth: '45%',
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    alignItems: 'center',
  },
  businessTypeButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  businessTypeText: {
    fontSize: 14,
    color: COLORS.text,
  },
  businessTypeTextSelected: {
    color: COLORS.white,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  halfWidth: {
    flex: 1,
  },
  calculateButton: {
    marginTop: SPACING.lg,
  },
  resultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  resultLabel: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  resultValue: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  totalItem: {
    paddingVertical: SPACING.md,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  alertBox: {
    backgroundColor: '#FFF3CD',
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
    padding: SPACING.md,
    marginTop: SPACING.lg,
    borderRadius: 4,
  },
  alertText: {
    fontSize: 14,
    color: '#856404',
  },
  actionButtons: {
    marginTop: SPACING.lg,
    gap: SPACING.md,
  },
  actionButton: {
    marginBottom: SPACING.sm,
  },
});