import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  RefreshControl,
  TextInput,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TransactionStackParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EnhancedLoadingSpinner } from '@/components/common/EnhancedLoadingSpinner';
import { RetryComponent, NetworkError, EmptyState } from '@/components/common/RetryComponent';
import { Input } from '@/components/common/Input';
import { DatePicker } from '@/components/common/DatePicker';

import { useGetTransactionsQuery, useDeleteTransactionMutation } from '@/store/api/transactionApi';
import { Transaction } from '@/types/transaction';
import { useErrorHandler } from '@/hooks/useErrorHandler';

import { formatCurrency, formatDate, formatRelativeTime } from '@/utils/formatters';
import { COLORS, SIZES, SPACING, TRANSACTION_CATEGORIES, PAYMENT_METHODS } from '@/utils/constants';

type Props = NativeStackScreenProps<TransactionStackParamList, 'TransactionList'>;

export const TransactionListScreen: React.FC<Props> = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    type: 'all' as 'all' | 'income' | 'expense',
    category: 'all',
    paymentMethod: 'all',
    dateRange: 'currentMonth' as 'currentMonth' | 'lastMonth' | 'last3Months' | 'last6Months' | 'year' | 'custom',
    customStartDate: '',
    customEndDate: '',
    minAmount: '',
    maxAmount: '',
  });

  const {
    handleError,
    handleAsyncOperation,
    showRetryDialog,
    clearError,
    error,
    isLoading,
  } = useErrorHandler();

  const getDateRange = () => {
    const currentDate = new Date();
    let startDate: Date;
    let endDate: Date = new Date();

    switch (filters.dateRange) {
      case 'currentMonth':
        startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        break;
      case 'lastMonth':
        startDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        endDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
        break;
      case 'last3Months':
        startDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 3, 1);
        break;
      case 'last6Months':
        startDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 6, 1);
        break;
      case 'year':
        startDate = new Date(currentDate.getFullYear(), 0, 1);
        break;
      case 'custom':
        startDate = filters.customStartDate ? new Date(filters.customStartDate) : new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        endDate = filters.customEndDate ? new Date(filters.customEndDate) : new Date();
        break;
      default:
        startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    }

    return {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
    };
  };

  const { startDate, endDate } = getDateRange();

  const {
    data: transactions,
    isLoading: isTransactionsLoading,
    error: transactionsError,
    refetch,
  } = useGetTransactionsQuery({
    type: filters.type === 'all' ? undefined : filters.type,
    category: filters.category === 'all' ? undefined : filters.category,
    paymentMethod: filters.paymentMethod === 'all' ? undefined : filters.paymentMethod,
    startDate,
    endDate,
    minAmount: filters.minAmount ? parseFloat(filters.minAmount) : undefined,
    maxAmount: filters.maxAmount ? parseFloat(filters.maxAmount) : undefined,
  });

  const [deleteTransaction, { isLoading: isDeleting }] = useDeleteTransactionMutation();

  const handleRefresh = async () => {
    setRefreshing(true);
    await handleAsyncOperation(
      () => refetch(),
      {
        showAlert: false,
        customMessage: 'Não foi possível atualizar as transações',
      }
    );
    setRefreshing(false);
  };

  const handleAddTransaction = (type: 'income' | 'expense') => {
    navigation.navigate('AddTransaction', { type });
  };

  const handleTransactionPress = (transaction: Transaction) => {
    navigation.navigate('TransactionDetail', { transactionId: transaction.id });
  };

  const handleDeleteTransaction = (transaction: Transaction) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Tem certeza que deseja excluir esta transação?\n\n${formatCurrency(transaction.amount)}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            const result = await handleAsyncOperation(
              () => deleteTransaction(transaction.id).unwrap(),
              {
                showAlert: true,
                customMessage: 'Não foi possível excluir a transação. Tente novamente.',
              }
            );
            
            if (result) {
              // Success - the RTK Query will automatically update the cache
              console.log('Transaction deleted successfully');
            }
          },
        },
      ]
    );
  };

  const clearFilters = () => {
    setFilters({
      type: 'all',
      category: 'all',
      paymentMethod: 'all',
      dateRange: 'currentMonth',
      customStartDate: '',
      customEndDate: '',
      minAmount: '',
      maxAmount: '',
    });
    setSearchQuery('');
  };

  const hasActiveFilters = () => {
    return filters.type !== 'all' ||
           filters.category !== 'all' ||
           filters.paymentMethod !== 'all' ||
           filters.dateRange !== 'currentMonth' ||
           filters.minAmount !== '' ||
           filters.maxAmount !== '' ||
           searchQuery.trim() !== '';
  };

  const filteredTransactions = useMemo(() => {
    if (!transactions) return [];
    
    let filtered = transactions;
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(transaction => 
        transaction.description?.toLowerCase().includes(query) ||
        transaction.category?.toLowerCase().includes(query) ||
        transaction.paymentMethod?.toLowerCase().includes(query) ||
        transaction.amount.toString().includes(query)
      );
    }
    
    return filtered;
  }, [transactions, searchQuery]);

  const getTotalByType = (type: 'income' | 'expense') => {
    if (!Array.isArray(filteredTransactions) || filteredTransactions.length === 0) return 0;
    return filteredTransactions
      .filter(t => t.type === type)
      .reduce((sum, t) => sum + Number(t.amount), 0);
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <TouchableOpacity
      onPress={() => handleTransactionPress(item)}
      onLongPress={() => handleDeleteTransaction(item)}
      activeOpacity={0.7}
    >
      <Card style={styles.transactionCard}>
        <View style={styles.transactionHeader}>
          <View style={styles.transactionInfo}>
            <Text style={styles.transactionCategory}>
              {item.category || 'Sem categoria'}
            </Text>
            <Text style={styles.transactionDescription} numberOfLines={1}>
              {item.description || 'Sem descrição'}
            </Text>
            <Text style={styles.transactionDate}>
              {formatRelativeTime(item.date)}
            </Text>
          </View>
          <View style={styles.transactionAmountContainer}>
            <Text style={[
              styles.transactionAmount,
              { color: item.type === 'income' ? COLORS.success : COLORS.error }
            ]}>
              {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
            </Text>
            <Text style={styles.paymentMethod}>
              {item.paymentMethod || 'Não informado'}
            </Text>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  const FilterModal = () => (
    <Modal
      visible={filterModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setFilterModalVisible(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Filtrar Transações</Text>
          <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
            <Text style={styles.modalCloseText}>Fechar</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {/* Type Filter */}
          <Text style={styles.filterSectionTitle}>Tipo</Text>
          <View style={styles.filterOptions}>
            {[
              { key: 'all', label: 'Todos' },
              { key: 'income', label: 'Receitas' },
              { key: 'expense', label: 'Despesas' },
            ].map((option) => (
              <TouchableOpacity
                key={option.key}
                style={[
                  styles.filterOption,
                  filters.type === option.key && styles.filterOptionSelected,
                ]}
                onPress={() => setFilters(prev => ({ ...prev, type: option.key as any }))}
              >
                <Text style={[
                  styles.filterOptionText,
                  filters.type === option.key && styles.filterOptionTextSelected,
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Category Filter */}
          <Text style={styles.filterSectionTitle}>Categoria</Text>
          <View style={styles.filterOptions}>
            <TouchableOpacity
              style={[
                styles.filterOption,
                filters.category === 'all' && styles.filterOptionSelected,
              ]}
              onPress={() => setFilters(prev => ({ ...prev, category: 'all' }))}
            >
              <Text style={[
                styles.filterOptionText,
                filters.category === 'all' && styles.filterOptionTextSelected,
              ]}>
                Todas
              </Text>
            </TouchableOpacity>
            {[...TRANSACTION_CATEGORIES.income, ...TRANSACTION_CATEGORIES.expense].map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.filterOption,
                  filters.category === category && styles.filterOptionSelected,
                ]}
                onPress={() => setFilters(prev => ({ ...prev, category }))}
              >
                <Text style={[
                  styles.filterOptionText,
                  filters.category === category && styles.filterOptionTextSelected,
                ]}>
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Payment Method Filter */}
          <Text style={styles.filterSectionTitle}>Método de Pagamento</Text>
          <View style={styles.filterOptions}>
            <TouchableOpacity
              style={[
                styles.filterOption,
                filters.paymentMethod === 'all' && styles.filterOptionSelected,
              ]}
              onPress={() => setFilters(prev => ({ ...prev, paymentMethod: 'all' }))}
            >
              <Text style={[
                styles.filterOptionText,
                filters.paymentMethod === 'all' && styles.filterOptionTextSelected,
              ]}>
                Todos
              </Text>
            </TouchableOpacity>
            {PAYMENT_METHODS.map((method) => (
              <TouchableOpacity
                key={method}
                style={[
                  styles.filterOption,
                  filters.paymentMethod === method && styles.filterOptionSelected,
                ]}
                onPress={() => setFilters(prev => ({ ...prev, paymentMethod: method }))}
              >
                <Text style={[
                  styles.filterOptionText,
                  filters.paymentMethod === method && styles.filterOptionTextSelected,
                ]}>
                  {method}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Date Range Filter */}
          <Text style={styles.filterSectionTitle}>Período</Text>
          <View style={styles.filterOptions}>
            {[
              { key: 'currentMonth', label: 'Este Mês' },
              { key: 'lastMonth', label: 'Mês Passado' },
              { key: 'last3Months', label: 'Últimos 3 Meses' },
              { key: 'last6Months', label: 'Últimos 6 Meses' },
              { key: 'year', label: 'Este Ano' },
              { key: 'custom', label: 'Personalizado' },
            ].map((option) => (
              <TouchableOpacity
                key={option.key}
                style={[
                  styles.filterOption,
                  filters.dateRange === option.key && styles.filterOptionSelected,
                ]}
                onPress={() => setFilters(prev => ({ ...prev, dateRange: option.key as any }))}
              >
                <Text style={[
                  styles.filterOptionText,
                  filters.dateRange === option.key && styles.filterOptionTextSelected,
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {filters.dateRange === 'custom' && (
            <View style={styles.customDateContainer}>
              <DatePicker
                label="Data Inicial"
                value={filters.customStartDate}
                onChangeText={(value) => setFilters(prev => ({ ...prev, customStartDate: value }))}
                placeholder="DD/MM/AAAA"
                maximumDate={filters.customEndDate ? new Date(filters.customEndDate) : new Date()}
              />
              <DatePicker
                label="Data Final"
                value={filters.customEndDate}
                onChangeText={(value) => setFilters(prev => ({ ...prev, customEndDate: value }))}
                placeholder="DD/MM/AAAA"
                minimumDate={filters.customStartDate ? new Date(filters.customStartDate) : undefined}
                maximumDate={new Date()}
              />
            </View>
          )}

          {/* Amount Range Filter */}
          <Text style={styles.filterSectionTitle}>Faixa de Valor</Text>
          <View style={styles.amountRangeContainer}>
            <Input
              label="Valor Mínimo"
              value={filters.minAmount}
              onChangeText={(value) => setFilters(prev => ({ ...prev, minAmount: value }))}
              placeholder="0,00"
              keyboardType="numeric"
            />
            <Input
              label="Valor Máximo"
              value={filters.maxAmount}
              onChangeText={(value) => setFilters(prev => ({ ...prev, maxAmount: value }))}
              placeholder="0,00"
              keyboardType="numeric"
            />
          </View>
        </ScrollView>

        <View style={styles.modalFooter}>
          <Button
            title="Limpar Filtros"
            onPress={clearFilters}
            variant="outline"
            style={styles.clearButton}
          />
          <Button
            title="Aplicar Filtros"
            onPress={() => setFilterModalVisible(false)}
            style={styles.applyButton}
          />
        </View>
      </View>
    </Modal>
  );

  if (isTransactionsLoading && !transactions) {
    return <EnhancedLoadingSpinner fullScreen text="Carregando transações..." type="default" />;
  }

  if (transactionsError && !transactions) {
    return (
      <NetworkError
        message="Não foi possível carregar as transações. Verifique sua conexão e tente novamente."
        onRetry={() => refetch()}
      />
    );
  }

  const totalIncome = getTotalByType('income');
  const totalExpense = getTotalByType('expense');
  const balance = totalIncome - totalExpense;

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <MaterialIcons name="search" size={20} color={COLORS.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar transações..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.textSecondary}
          />
          {searchQuery.trim() !== '' && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <MaterialIcons name="clear" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Receitas</Text>
          <Text style={[styles.summaryValue, { color: COLORS.success }]}>
            {formatCurrency(totalIncome)}
          </Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Despesas</Text>
          <Text style={[styles.summaryValue, { color: COLORS.error }]}>
            {formatCurrency(totalExpense)}
          </Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Saldo</Text>
          <Text style={[
            styles.summaryValue,
            { color: balance >= 0 ? COLORS.success : COLORS.error }
          ]}>
            {formatCurrency(balance)}
          </Text>
        </Card>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        <View style={styles.filterButtonContainer}>
          <Button
            title="Filtrar"
            onPress={() => setFilterModalVisible(true)}
            variant="outline"
            style={styles.actionButton}
            icon={<MaterialIcons name="filter-list" size={20} color={COLORS.primary} />}
          />
          {hasActiveFilters() && (
            <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
              <MaterialIcons name="clear" size={16} color={COLORS.error} />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.addButtonContainer}>
          <Button
            title="+ Receita"
            onPress={() => handleAddTransaction('income')}
            style={[styles.addButton, { backgroundColor: COLORS.success }]}
          />
          <Button
            title="+ Despesa"
            onPress={() => handleAddTransaction('expense')}
            style={[styles.addButton, { backgroundColor: COLORS.error }]}
          />
        </View>
      </View>

      {/* Results Count */}
      {hasActiveFilters() && (
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsText}>
            {filteredTransactions.length} transação{filteredTransactions.length !== 1 ? 'ões' : ''} encontrada{filteredTransactions.length !== 1 ? 's' : ''}
          </Text>
        </View>
      )}

      {/* Transactions List */}
      <FlatList
        data={filteredTransactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <EmptyState
            title={searchQuery.trim() || hasActiveFilters() ? 'Nenhuma transação encontrada' : 'Nenhuma transação'}
            message={
              searchQuery.trim() || hasActiveFilters()
                ? 'Tente ajustar os filtros ou a busca para encontrar o que procura.'
                : 'Adicione sua primeira transação para começar a controlar suas finanças.'
            }
            icon="receipt-long"
          />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      <FilterModal />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  summaryContainer: {
    flexDirection: 'row',
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  summaryCard: {
    flex: 1,
    padding: SPACING.md,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  summaryValue: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
  },
  actionContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
  },
  addButtonContainer: {
    flex: 2,
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  addButton: {
    flex: 1,
  },
  listContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  transactionCard: {
    padding: SPACING.md,
    marginVertical: SPACING.xs,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  transactionAmountContainer: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: SIZES.medium,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  paymentMethod: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.xs,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl * 2,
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
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  modalCloseText: {
    fontSize: SIZES.medium,
    color: COLORS.primary,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: SPACING.lg,
  },
  filterSectionTitle: {
    fontSize: SIZES.medium,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
    marginTop: SPACING.lg,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  filterOption: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterOptionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterOptionText: {
    fontSize: SIZES.small,
    color: COLORS.text,
    fontWeight: '500',
  },
  filterOptionTextSelected: {
    color: COLORS.background,
  },
  searchContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.background,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchIcon: {
    marginRight: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: SIZES.medium,
    color: COLORS.text,
    paddingVertical: 2,
  },
  filterButtonContainer: {
    flex: 1,
    position: 'relative',
  },
  clearFiltersButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  resultsContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  resultsText: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  customDateContainer: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  amountRangeContainer: {
    gap: SPACING.md,
  },
  clearButton: {
    marginBottom: SPACING.md,
  },
  modalFooter: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  applyButton: {
    marginBottom: SPACING.md,
  },
});