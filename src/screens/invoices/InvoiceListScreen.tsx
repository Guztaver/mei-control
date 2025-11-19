import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { InvoiceStackParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Input } from '@/components/common/Input';

import { useGetInvoicesQuery, useDeleteInvoiceMutation } from '@/store/api/invoiceApi';
import { useGenerateNFEMutation } from '@/store/api/nfeApi';
import { Invoice } from '@/types/invoice';

import { COLORS, SPACING } from '@/utils/constants';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { getSpacing, isTablet } from '@/utils/responsive';

type Props = NativeStackScreenProps<InvoiceStackParamList, 'InvoiceList'>;

interface InvoiceItemProps {
  invoice: Invoice;
  onPress: (invoice: Invoice) => void;
  onGenerateNFE: (invoice: Invoice) => void;
  onDelete: (invoice: Invoice) => void;
}

const InvoiceItem: React.FC<InvoiceItemProps> = ({ 
  invoice, 
  onPress, 
  onGenerateNFE, 
  onDelete 
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return COLORS.success;
      case 'pending': return COLORS.warning;
      case 'overdue': return COLORS.error;
      case 'cancelled': return COLORS.textSecondary;
      default: return COLORS.textSecondary;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'paid': return 'Paga';
      case 'pending': return 'Pendente';
      case 'overdue': return 'Vencida';
      case 'cancelled': return 'Cancelada';
      default: return status;
    }
  };

  const isOverdue = invoice.status === 'pending' && 
    invoice.dueDate && 
    new Date(invoice.dueDate) < new Date();

  return (
    <TouchableOpacity 
      style={styles.invoiceItem}
      onPress={() => onPress(invoice)}
      activeOpacity={0.7}
    >
      <View style={styles.invoiceHeader}>
        <View style={styles.invoiceInfo}>
          <Text style={styles.invoiceNumber}>NF #{invoice.number}</Text>
          <Text style={styles.clientName}>{invoice.clientName || 'Sem cliente'}</Text>
        </View>
        <View style={styles.invoiceStatus}>
          <Text style={[styles.statusText, { color: getStatusColor(invoice.status) }]}>
            {getStatusText(invoice.status)}
          </Text>
        </View>
      </View>

       <View style={styles.invoiceDetails}>
         <Text style={styles.invoiceAmount}>{formatCurrency(Number(invoice.amount))}</Text>
         <Text style={styles.invoiceDate}>
           Emissão: {formatDate(invoice.issueDate, 'display')}
         </Text>
         {invoice.dueDate && (
           <Text style={[
             styles.invoiceDate,
             isOverdue && styles.overdueText
           ]}>
             Vencimento: {formatDate(invoice.dueDate, 'display')}
           </Text>
         )}
         
         {invoice.xmlUrl && (
           <View style={styles.nfeIndicator}>
             <MaterialIcons name="description" size={12} color={COLORS.success} />
             <Text style={styles.nfeIndicatorText}>NF-e Gerada</Text>
           </View>
         )}
       </View>

      <View style={styles.invoiceActions}>
        {invoice.status === 'pending' && invoice.clientName && invoice.clientCnpj && (
          <TouchableOpacity
            style={[styles.actionButton, styles.generateButton]}
            onPress={() => onGenerateNFE(invoice)}
          >
            <MaterialIcons name="description" size={16} color={COLORS.background} />
            <Text style={styles.actionButtonText}>Gerar NF-e</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => onDelete(invoice)}
        >
          <MaterialIcons name="delete" size={16} color={COLORS.error} />
          <Text style={[styles.actionButtonText, { color: COLORS.error }]}>Excluir</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

export const InvoiceListScreen: React.FC<Props> = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [filters, setFilters] = useState({
    status: 'all',
    clientName: '',
    startDate: '',
    endDate: '',
  });

  const {
    data: invoices = [],
    isLoading,
    refetch,
  } = useGetInvoicesQuery(filters);

  const [deleteInvoice] = useDeleteInvoiceMutation();
  const [generateNFE] = useGenerateNFEMutation();

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleGenerateNFE = async (invoice: Invoice) => {
    if (!invoice.clientName || !invoice.clientCnpj) {
      Alert.alert(
        'Dados Incompletos',
        'É necessário preencher o nome e CNPJ do cliente para gerar a NF-e.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      const result = await generateNFE(invoice.id).unwrap();

      Alert.alert(
        'NF-e Gerada',
        `NF-e ${result.number} gerada com sucesso!\n\nChave de acesso: ${result.accessKey}`,
        [
          {
            text: 'Visualizar',
            onPress: () => navigation.navigate('InvoiceDetail', { invoiceId: invoice.id }),
          },
          {
            text: 'OK',
            style: 'cancel',
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        'Erro',
        error.data?.error || 'Não foi possível gerar a NF-e'
      );
    }
  };

  const handleDeleteInvoice = (invoice: Invoice) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Tem certeza que deseja excluir a nota fiscal #${invoice.number}?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteInvoice(invoice.id).unwrap();
              Alert.alert('Sucesso', 'Nota fiscal excluída com sucesso');
            } catch (error: any) {
              Alert.alert('Erro', error.data?.error || 'Não foi possível excluir a nota fiscal');
            }
          },
        },
      ]
    );
  };

  const handleInvoicePress = (invoice: Invoice) => {
    navigation.navigate('InvoiceDetail', { invoiceId: invoice.id });
  };

  const getFilteredInvoices = () => {
    let filtered = [...invoices];

    if (filters.status !== 'all') {
      filtered = filtered.filter(invoice => invoice.status === filters.status);
    }

    if (filters.clientName) {
      filtered = filtered.filter(invoice => 
        invoice.clientName?.toLowerCase().includes(filters.clientName.toLowerCase())
      );
    }

    return filtered;
  };

  const getStatistics = () => {
    const filtered = getFilteredInvoices();
    const stats = {
      total: filtered.length,
      totalValue: filtered.reduce((sum, inv) => sum + Number(inv.amount), 0),
      pending: filtered.filter(inv => inv.status === 'pending').length,
      paid: filtered.filter(inv => inv.status === 'paid').length,
      overdue: filtered.filter(inv => inv.status === 'overdue').length,
    };

    return stats;
  };

  const stats = getStatistics();

  if (isLoading && invoices.length === 0) {
    return <LoadingSpinner fullScreen text="Carregando notas fiscais..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Notas Fiscais</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.navigate('NFETemplates')}
          >
            <MaterialIcons name="description" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setFilterModalVisible(true)}
          >
            <MaterialIcons name="filter-list" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Statistics */}
      <Card style={styles.statsCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatCurrency(stats.totalValue)}</Text>
            <Text style={styles.statLabel}>Valor Total</Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: COLORS.warning }]}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pendentes</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: COLORS.success }]}>{stats.paid}</Text>
            <Text style={styles.statLabel}>Pagas</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: COLORS.error }]}>{stats.overdue}</Text>
            <Text style={styles.statLabel}>Vencidas</Text>
          </View>
        </View>
      </Card>

      {/* Invoice List */}
      <FlatList
        data={getFilteredInvoices()}
        renderItem={({ item }) => (
          <InvoiceItem
            invoice={item}
            onPress={handleInvoicePress}
            onGenerateNFE={handleGenerateNFE}
            onDelete={handleDeleteInvoice}
          />
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialIcons name="description" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>Nenhuma nota fiscal encontrada</Text>
            <Button
              title="Criar Primeira Nota"
              onPress={() => navigation.navigate('AddInvoice' as never)}
              style={styles.createButton}
            />
          </View>
        }
      />

      {/* Filter Modal */}
      <Modal
        visible={filterModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filtrar Notas</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setFilterModalVisible(false)}
            >
              <MaterialIcons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Input
              label="Nome do Cliente"
              value={filters.clientName}
              onChangeText={(value) => setFilters(prev => ({ ...prev, clientName: value }))}
              placeholder="Buscar por nome"
            />

            <View style={styles.statusFilter}>
              <Text style={styles.filterLabel}>Status</Text>
              <View style={styles.statusOptions}>
                {['all', 'pending', 'paid', 'overdue', 'cancelled'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      filters.status === status && styles.statusOptionSelected,
                    ]}
                    onPress={() => setFilters(prev => ({ ...prev, status }))}
                  >
                    <Text style={[
                      styles.statusOptionText,
                      filters.status === status && styles.statusOptionTextSelected,
                    ]}>
                      {status === 'all' ? 'Todas' :
                       status === 'pending' ? 'Pendentes' :
                       status === 'paid' ? 'Pagas' :
                       status === 'overdue' ? 'Vencidas' : 'Canceladas'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalActions}>
            <Button
              title="Limpar Filtros"
              onPress={() => setFilters({
                status: 'all',
                clientName: '',
                startDate: '',
                endDate: '',
              })}
              variant="outline"
              style={styles.modalButton}
            />
            <Button
              title="Aplicar Filtros"
              onPress={() => setFilterModalVisible(false)}
              style={styles.modalButton}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: getSpacing(1),
    paddingBottom: getSpacing(0.5),
  },
  title: {
    fontSize: isTablet() ? 28 : 24,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  filterButton: {
    padding: getSpacing(0.5),
    borderRadius: 8,
    backgroundColor: COLORS.surface,
  },
  statsCard: {
    marginHorizontal: getSpacing(1),
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: getSpacing(0.75),
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: isTablet() ? 20 : 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    marginTop: getSpacing(0.25),
  },
  listContainer: {
    padding: getSpacing(1),
    paddingBottom: getSpacing(2),
  },
  invoiceItem: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: getSpacing(1),
    marginBottom: getSpacing(0.75),
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: getSpacing(0.75),
  },
  invoiceInfo: {
    flex: 1,
  },
  invoiceNumber: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  clientName: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
  },
  invoiceStatus: {
    alignItems: 'flex-end',
  },
  statusText: {
    fontSize: isTablet() ? 14 : 12,
    fontWeight: '600',
  },
  invoiceDetails: {
    marginBottom: getSpacing(0.75),
  },
  invoiceAmount: {
    fontSize: isTablet() ? 20 : 18,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: getSpacing(0.25),
  },
  invoiceDate: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
  },
  overdueText: {
    color: COLORS.error,
    fontWeight: '600',
  },
  invoiceActions: {
    flexDirection: 'row',
    gap: getSpacing(0.5),
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: getSpacing(0.75),
    paddingVertical: getSpacing(0.5),
    borderRadius: 6,
    gap: getSpacing(0.25),
  },
  generateButton: {
    backgroundColor: COLORS.primary,
  },
  deleteButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  actionButtonText: {
    fontSize: isTablet() ? 12 : 10,
    fontWeight: '500',
    color: COLORS.background,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: getSpacing(4),
  },
  emptyText: {
    fontSize: isTablet() ? 18 : 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: getSpacing(1),
    marginBottom: getSpacing(2),
  },
  createButton: {
    paddingHorizontal: getSpacing(3),
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: getSpacing(1),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: isTablet() ? 20 : 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  closeButton: {
    padding: getSpacing(0.5),
  },
  modalContent: {
    flex: 1,
    padding: getSpacing(1),
  },
  statusFilter: {
    marginBottom: getSpacing(1),
  },
  filterLabel: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(0.75),
  },
  statusOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: getSpacing(0.5),
  },
  statusOption: {
    paddingHorizontal: getSpacing(1),
    paddingVertical: getSpacing(0.5),
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusOptionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  statusOptionText: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  statusOptionTextSelected: {
    color: COLORS.background,
  },
  modalActions: {
    flexDirection: 'row',
    gap: getSpacing(0.75),
    padding: getSpacing(1),
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalButton: {
    flex: 1,
  },
  nfeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: getSpacing(0.5),
    gap: getSpacing(0.25),
  },
  nfeIndicatorText: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.success,
    fontWeight: '500',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: getSpacing(0.5),
  },
  headerButton: {
    padding: getSpacing(0.5),
    borderRadius: 8,
    backgroundColor: COLORS.surface,
  },
});