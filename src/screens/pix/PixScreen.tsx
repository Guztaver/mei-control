import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainTabParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

import { useGetPixKeysQuery, useGetPixTransactionsQuery, useGetPixLimitsQuery } from '@/store/api/pixApi';
import { PixKey, PixTransaction } from '@/types/pix';

import { COLORS, SPACING } from '@/utils/constants';
import { formatCurrency, formatRelativeTime } from '@/utils/formatters';
import { getSpacing, isTablet } from '@/utils/responsive';

type Props = NativeStackScreenProps<MainTabParamList, 'Pix'>;

export const PixScreen: React.FC<Props> = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'send' | 'receive' | 'history'>('send');

  const {
    data: pixKeys,
    isLoading: keysLoading,
    refetch: refetchKeys,
  } = useGetPixKeysQuery();

  const {
    data: transactions,
    isLoading: transactionsLoading,
    refetch: refetchTransactions,
  } = useGetPixTransactionsQuery({});

  const {
    data: limits,
    isLoading: limitsLoading,
    refetch: refetchLimits,
  } = useGetPixLimitsQuery();

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetchKeys(),
      refetchTransactions(),
      refetchLimits(),
    ]);
    setRefreshing(false);
  };

  const handleSendPix = () => {
    navigation.navigate('SendPix' as never);
  };

  const handleGenerateQR = () => {
    navigation.navigate('GenerateQR' as never);
  };

  const handleManageKeys = () => {
    navigation.navigate('PixKeys' as never);
  };

  const getStatusColor = (status: PixTransaction['status']) => {
    switch (status) {
      case 'completed': return COLORS.success;
      case 'pending': return COLORS.warning;
      case 'failed': return COLORS.error;
      case 'refunded': return COLORS.info;
      default: return COLORS.textSecondary;
    }
  };

  const getStatusText = (status: PixTransaction['status']) => {
    switch (status) {
      case 'completed': return 'Concluído';
      case 'pending': return 'Pendente';
      case 'failed': return 'Falhou';
      case 'refunded': return 'Estornado';
      default: return status;
    }
  };

  const getKeyIcon = (type: PixKey['type']) => {
    switch (type) {
      case 'cpf': return 'person';
      case 'cnpj': return 'business';
      case 'email': return 'email';
      case 'phone': return 'phone';
      case 'random': return 'vpn-key';
      default: return 'vpn-key';
    }
  };

  const renderTransaction = ({ item }: { item: PixTransaction }) => (
    <Card style={styles.transactionCard}>
      <View style={styles.transactionHeader}>
        <View style={styles.transactionInfo}>
          <Text style={styles.recipientName}>{item.recipientName}</Text>
          <Text style={styles.transactionDescription} numberOfLines={1}>
            {item.description || 'Transferência PIX'}
          </Text>
          <Text style={styles.transactionTime}>
            {formatRelativeTime(item.createdAt)}
          </Text>
        </View>
        <View style={styles.transactionAmountContainer}>
          <Text style={styles.transactionAmount}>
            {formatCurrency(item.amount)}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
          </View>
        </View>
      </View>
    </Card>
  );

  if (keysLoading || transactionsLoading || limitsLoading) {
    return <LoadingSpinner fullScreen text="Carregando PIX..." />;
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>PIX</Text>
        <Text style={styles.subtitle}>Transferências instantâneas</Text>
      </View>

      {/* Limits Card */}
      {limits && (
        <Card style={styles.limitsCard}>
          <Text style={styles.limitsTitle}>Seus Limites</Text>
          <View style={styles.limitsRow}>
            <View style={styles.limitItem}>
              <Text style={styles.limitLabel}>Diário</Text>
              <Text style={styles.limitValue}>
                {formatCurrency(limits.remainingDaily || 0)} / {formatCurrency(limits.dailyLimit || 0)}
              </Text>
            </View>
            <View style={styles.limitItem}>
              <Text style={styles.limitLabel}>Mensal</Text>
              <Text style={styles.limitValue}>
                {formatCurrency(limits.remainingMonthly || 0)} / {formatCurrency(limits.monthlyLimit || 0)}
              </Text>
            </View>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${(limits.dailyLimit || 0) > 0 ? (((limits.dailyLimit || 0) - (limits.remainingDaily || 0)) / (limits.dailyLimit || 0)) * 100 : 0}%`
                }
              ]}
            />
          </View>
        </Card>
      )}

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        {[
          { key: 'send', label: 'Enviar', icon: 'arrow-upward' },
          { key: 'receive', label: 'Receber', icon: 'arrow-downward' },
          { key: 'history', label: 'Histórico', icon: 'history' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tabButton,
              activeTab === tab.key && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <MaterialIcons
              name={tab.icon as any}
              size={20}
              color={activeTab === tab.key ? COLORS.primary : COLORS.textSecondary}
            />
            <Text style={[
              styles.tabButtonText,
              activeTab === tab.key && styles.tabButtonTextActive,
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {activeTab === 'send' && (
        <View style={styles.tabContent}>
          <Card style={styles.actionCard}>
            <MaterialIcons name="send" size={48} color={COLORS.primary} style={styles.actionIcon} />
            <Text style={styles.actionTitle}>Enviar PIX</Text>
            <Text style={styles.actionDescription}>
              Transferência instantânea para qualquer chave PIX
            </Text>
            <Button
              title="Enviar PIX"
              onPress={handleSendPix}
              style={styles.actionButton}
            />
          </Card>

          {pixKeys && pixKeys.length > 0 && (
            <Card style={styles.keysCard}>
              <View style={styles.keysHeader}>
                <Text style={styles.keysTitle}>Suas Chaves PIX</Text>
                <TouchableOpacity onPress={handleManageKeys}>
                  <Text style={styles.manageKeysText}>Gerenciar</Text>
                </TouchableOpacity>
              </View>
              {pixKeys.slice(0, 3).map((key) => (
                <View key={key.id} style={styles.keyItem}>
                  <View style={styles.keyIconContainer}>
                    <MaterialIcons name={getKeyIcon(key.type)} size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.keyInfo}>
                    <Text style={styles.keyType}>{key.type.toUpperCase()}</Text>
                    <Text style={styles.keyValue}>{key.value}</Text>
                  </View>
                  {key.isDefault && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultText}>Padrão</Text>
                    </View>
                  )}
                </View>
              ))}
            </Card>
          )}
        </View>
      )}

      {activeTab === 'receive' && (
        <View style={styles.tabContent}>
          <Card style={styles.actionCard}>
            <MaterialIcons name="qr-code-2" size={48} color={COLORS.primary} style={styles.actionIcon} />
            <Text style={styles.actionTitle}>Gerar QR Code</Text>
            <Text style={styles.actionDescription}>
              Crie um QR Code para receber pagamentos
            </Text>
            <Button
              title="Gerar QR Code"
              onPress={handleGenerateQR}
              style={styles.actionButton}
            />
          </Card>

          <Card style={styles.receiveInfoCard}>
            <Text style={styles.receiveInfoTitle}>Como receber PIX?</Text>
            <View style={styles.receiveSteps}>
              <View style={styles.stepItem}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>1</Text>
                </View>
                <Text style={styles.stepText}>Gere um QR Code ou compartilhe sua chave PIX</Text>
              </View>
              <View style={styles.stepItem}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>2</Text>
                </View>
                <Text style={styles.stepText}>O pagador escaneia o QR Code ou usa sua chave</Text>
              </View>
              <View style={styles.stepItem}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>3</Text>
                </View>
                <Text style={styles.stepText}>Dinheiro cai na sua conta instantaneamente</Text>
              </View>
            </View>
          </Card>
        </View>
      )}

      {activeTab === 'history' && (
        <View style={styles.tabContent}>
          {transactions && transactions.length > 0 ? (
            transactions.map((transaction) => (
              <View key={transaction.id} style={styles.transactionWrapper}>
                {renderTransaction({ item: transaction })}
              </View>
            ))
          ) : (
            <Card style={styles.emptyCard}>
              <MaterialIcons name="history" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyTitle}>Nenhuma transação</Text>
              <Text style={styles.emptyDescription}>
                Suas transações PIX aparecerão aqui
              </Text>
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
  header: {
    padding: getSpacing(1.5),
    alignItems: 'center',
  },
  title: {
    fontSize: isTablet() ? 32 : 28,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  subtitle: {
    fontSize: isTablet() ? 18 : 16,
    color: COLORS.textSecondary,
  },
  limitsCard: {
    marginHorizontal: getSpacing(1),
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
  },
  limitsTitle: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(1),
  },
  limitsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: getSpacing(1),
  },
  limitItem: {
    flex: 1,
    alignItems: 'center',
  },
  limitLabel: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.25),
  },
  limitValue: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  progressBar: {
    height: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: getSpacing(1),
    marginBottom: getSpacing(1),
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: getSpacing(0.25),
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: getSpacing(0.75),
    borderRadius: 8,
    gap: getSpacing(0.5),
  },
  tabButtonActive: {
    backgroundColor: COLORS.primary,
  },
  tabButtonText: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  tabButtonTextActive: {
    color: COLORS.background,
  },
  tabContent: {
    paddingHorizontal: getSpacing(1),
  },
  actionCard: {
    alignItems: 'center',
    padding: getSpacing(2),
    marginBottom: getSpacing(1),
  },
  actionIcon: {
    marginBottom: getSpacing(1),
  },
  actionTitle: {
    fontSize: isTablet() ? 20 : 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(0.5),
  },
  actionDescription: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: getSpacing(1.5),
  },
  actionButton: {
    width: '100%',
  },
  keysCard: {
    padding: getSpacing(1),
    marginBottom: getSpacing(1),
  },
  keysHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: getSpacing(1),
  },
  keysTitle: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  manageKeysText: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.primary,
    fontWeight: '500',
  },
  keyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: getSpacing(0.75),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  keyInfo: {
    flex: 1,
  },
  keyType: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.25),
  },
  keyValue: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  defaultBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: getSpacing(0.5),
    paddingVertical: getSpacing(0.25),
    borderRadius: 12,
  },
  defaultText: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.background,
    fontWeight: '500',
  },
  receiveInfoCard: {
    padding: getSpacing(1.5),
  },
  receiveInfoTitle: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(1.5),
  },
  receiveSteps: {
    gap: getSpacing(1),
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: getSpacing(1),
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.background,
  },
  stepText: {
    flex: 1,
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.text,
    lineHeight: 20,
  },
  transactionWrapper: {
    marginBottom: getSpacing(0.5),
  },
  transactionCard: {
    padding: getSpacing(1),
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  transactionInfo: {
    flex: 1,
    marginRight: getSpacing(1),
  },
  recipientName: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  transactionDescription: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.25),
  },
  transactionTime: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.textSecondary,
  },
  transactionAmountContainer: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  statusBadge: {
    paddingHorizontal: getSpacing(0.5),
    paddingVertical: getSpacing(0.25),
    borderRadius: 12,
  },
  statusText: {
    fontSize: isTablet() ? 10 : 8,
    color: COLORS.background,
    fontWeight: '500',
  },
  emptyCard: {
    alignItems: 'center',
    padding: getSpacing(3),
  },
  emptyTitle: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: getSpacing(1),
    marginBottom: getSpacing(0.5),
  },
  emptyDescription: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  keyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: getSpacing(1),
  },
});