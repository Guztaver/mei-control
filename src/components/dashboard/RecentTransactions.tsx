import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Card } from '@/components/common/Card';
import { Transaction } from '@/types/transaction';
import { formatCurrency, formatDate, formatRelativeTime } from '@/utils/formatters';
import { COLORS, SIZES, SPACING } from '@/utils/constants';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TransactionStackParamList } from '@/navigation/types';

interface RecentTransactionsProps {
  transactions?: Transaction[];
  onSeeAll?: () => void;
}

export const RecentTransactions: React.FC<RecentTransactionsProps> = ({
  transactions = [],
  onSeeAll,
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<TransactionStackParamList>>();

  const handleTransactionPress = (transaction: Transaction) => {
    navigation.navigate('TransactionDetail', { transactionId: transaction.id });
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <TouchableOpacity
      onPress={() => handleTransactionPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.transactionItem}>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionCategory} numberOfLines={1}>
            {item.category || 'Sem categoria'}
          </Text>
          <Text style={styles.transactionDescription} numberOfLines={1}>
            {item.description || 'Sem descrição'}
          </Text>
          <Text style={styles.transactionDate}>
            {formatRelativeTime(item.date)}
          </Text>
        </View>
        <Text style={[
          styles.transactionAmount,
          { color: item.type === 'income' ? COLORS.success : COLORS.error }
        ]}>
          {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <Card style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Transações Recentes</Text>
        {onSeeAll && (
          <TouchableOpacity onPress={onSeeAll}>
            <Text style={styles.seeAllText}>Ver todas</Text>
          </TouchableOpacity>
        )}
      </View>

      {(!transactions || transactions.length === 0) ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Nenhuma transação ainda</Text>
          <Text style={styles.emptySubtext}>
            Comece adicionando sua primeira receita ou despesa
          </Text>
        </View>
      ) : (
        <FlatList
          data={transactions.slice(0, 5)}
          renderItem={renderTransaction}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  seeAllText: {
    fontSize: SIZES.medium,
    color: COLORS.primary,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyText: {
    fontSize: SIZES.medium,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  emptySubtext: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  transactionInfo: {
    flex: 1,
    marginRight: SPACING.md,
  },
  transactionCategory: {
    fontSize: SIZES.medium,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  transactionDescription: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
  },
  transactionAmount: {
    fontSize: SIZES.medium,
    fontWeight: 'bold',
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.xs,
  },
});