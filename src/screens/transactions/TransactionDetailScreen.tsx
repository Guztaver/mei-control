import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TransactionStackParamList } from '@/navigation/types';

import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

import { useGetTransactionQuery, useDeleteTransactionMutation } from '@/store/api/transactionApi';

import { formatCurrency, formatDate } from '@/utils/formatters';
import { COLORS, SIZES, SPACING } from '@/utils/constants';

type Props = NativeStackScreenProps<TransactionStackParamList, 'TransactionDetail'>;

export const TransactionDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { transactionId } = route.params;

  const {
    data: transaction,
    isLoading,
    error,
  } = useGetTransactionQuery(transactionId);

  const [deleteTransaction] = useDeleteTransactionMutation();

  const handleEdit = () => {
    // TODO: Navigate to edit screen
    Alert.alert('Em breve', 'Funcionalidade de edição em desenvolvimento');
  };

  const handleDelete = () => {
    Alert.alert(
      'Confirmar Exclusão',
      `Tem certeza que deseja excluir esta transação?\n\n${formatCurrency(transaction?.amount || 0)}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransaction(transactionId).unwrap();
              navigation.goBack();
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível excluir a transação');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return <LoadingSpinner fullScreen text="Carregando transação..." />;
  }

  if (error || !transaction) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Transação não encontrada</Text>
        <Button
          title="Voltar"
          onPress={() => navigation.goBack()}
          style={styles.errorButton}
        />
      </View>
    );
  }

  const DetailRow = ({ label, value }: { label: string; value: string }) => (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {/* Amount and Type Card */}
        <Card style={styles.amountCard}>
          <View style={styles.amountHeader}>
            <Text style={styles.transactionType}>
              {transaction.type === 'income' ? 'Receita' : 'Despesa'}
            </Text>
            <View style={[
              styles.typeIndicator,
              { backgroundColor: transaction.type === 'income' ? COLORS.success : COLORS.error }
            ]} />
          </View>
          <Text style={[
            styles.amount,
            { color: transaction.type === 'income' ? COLORS.success : COLORS.error }
          ]}>
            {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
          </Text>
        </Card>

        {/* Transaction Details */}
        <Card style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Detalhes da Transação</Text>
          
          <DetailRow
            label="Categoria"
            value={transaction.category || 'Sem categoria'}
          />
          <DetailRow
            label="Descrição"
            value={transaction.description || 'Sem descrição'}
          />
          <DetailRow
            label="Data"
            value={formatDate(transaction.date, 'datetime')}
          />
          <DetailRow
            label="Forma de Pagamento"
            value={transaction.paymentMethod || 'Não informado'}
          />
          <DetailRow
            label="Data de Cadastro"
            value={formatDate(transaction.createdAt, 'datetime')}
          />
        </Card>

        {/* Additional Information */}
        {transaction.invoiceId && (
          <Card style={styles.detailsCard}>
            <Text style={styles.sectionTitle}>Informações da NF-e</Text>
            <DetailRow
              label="Vinculado à NF-e"
              value={`ID: ${transaction.invoiceId}`}
            />
          </Card>
        )}

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <Button
            title="Editar"
            onPress={handleEdit}
            variant="outline"
            style={styles.actionButton}
          />
          <Button
            title="Excluir"
            onPress={handleDelete}
            variant="danger"
            style={styles.actionButton}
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
  amountCard: {
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  amountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  transactionType: {
    fontSize: SIZES.medium,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginRight: SPACING.sm,
  },
  typeIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  amount: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  detailsCard: {
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailLabel: {
    fontSize: SIZES.medium,
    color: COLORS.textSecondary,
    flex: 1,
  },
  detailValue: {
    fontSize: SIZES.medium,
    color: COLORS.text,
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  actionContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  actionButton: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  errorText: {
    fontSize: SIZES.medium,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  errorButton: {
    minWidth: 120,
  },
});