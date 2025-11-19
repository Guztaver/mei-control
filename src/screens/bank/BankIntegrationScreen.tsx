import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { COLORS, SPACING } from '@/utils/constants';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { useGetBankAccountsQuery, useSyncBankTransactionsMutation } from '@/store/api/bankIntegrationApi';

export const BankIntegrationScreen: React.FC = () => {
  const [refreshing, setRefreshing] = useState(false);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [bankCode, setBankCode] = useState('');
  const [branch, setBranch] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountType, setAccountType] = useState('');
  
  const { data: accounts, isLoading, error, refetch } = useGetBankAccountsQuery({});
  const [syncTransactions, { isLoading: isSyncing }] = useSyncBankTransactionsMutation();

  const handleSync = async (accountId: string) => {
    try {
      await syncTransactions({ accountId }).unwrap();
      Alert.alert('Sucesso', 'Transações sincronizadas com sucesso!');
    } catch (error) {
      Alert.alert('Erro', 'Falha ao sincronizar transações');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const getBankIcon = (bankCode: string) => {
    const iconMap: { [key: string]: string } = {
      '001': 'account-balance',
      '033': 'account-balance-wallet',
      '104': 'credit-card',
      '237': 'account-balance',
      '341': 'savings',
    };
    return iconMap[bankCode] || 'account-balance';
  };

  const getBankName = (bankCode: string) => {
    const bankMap: { [key: string]: string } = {
      '001': 'Banco do Brasil',
      '033': 'Santander',
      '104': 'Caixa Econômica',
      '237': 'Bradesco',
      '341': 'Itaú',
    };
    return bankMap[bankCode] || `Banco ${bankCode}`;
  };

  if (showAddAccount) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
        <View style={{ padding: SPACING.md }}>
          <Text style={{ 
            fontSize: 24, 
            fontWeight: 'bold', 
            color: COLORS.text,
            marginBottom: SPACING.lg 
          }}>
            Adicionar Conta Bancária
          </Text>
          
          <Card style={{ marginBottom: SPACING.md }}>
            <Input
              placeholder="Número do Banco (ex: 001)"
              value={bankCode}
              onChangeText={setBankCode}
              style={{ marginBottom: SPACING.md }}
            />
            <Input
              placeholder="Agência"
              value={branch}
              onChangeText={setBranch}
              style={{ marginBottom: SPACING.md }}
            />
            <Input
              placeholder="Número da Conta"
              value={accountNumber}
              onChangeText={setAccountNumber}
              style={{ marginBottom: SPACING.md }}
            />
            <Input
              placeholder="Tipo de Conta (corrente/poupança)"
              value={accountType}
              onChangeText={setAccountType}
              style={{ marginBottom: SPACING.md }}
            />
          </Card>

          <View style={{ flexDirection: 'row', gap: SPACING.md }}>
            <Button
              title="Cancelar"
              variant="outline"
              onPress={() => setShowAddAccount(false)}
              style={{ flex: 1 }}
            />
            <Button
              title="Adicionar"
              onPress={() => {
                setShowAddAccount(false);
                Alert.alert('Sucesso', 'Conta adicionada com sucesso!');
              }}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: SPACING.md }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={{ 
          flexDirection: 'row', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: SPACING.lg 
        }}>
          <Text style={{ 
            fontSize: 24, 
            fontWeight: 'bold', 
            color: COLORS.text 
          }}>
            Contas Bancárias
          </Text>
          
          <TouchableOpacity
            onPress={() => setShowAddAccount(true)}
            style={{
              backgroundColor: COLORS.primary,
              borderRadius: 50,
              padding: SPACING.sm,
            }}
          >
            <MaterialIcons name="add" size={24} color={COLORS.background} />
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center' }}>
            Carregando contas...
          </Text>
        ) : error ? (
          <Card>
            <Text style={{ color: COLORS.error, textAlign: 'center' }}>
              Erro ao carregar contas bancárias
            </Text>
          </Card>
        ) : accounts && accounts.length > 0 ? (
          accounts.map((account) => (
            <Card key={account.id} style={{ marginBottom: SPACING.md }}>
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'center',
                marginBottom: SPACING.md 
              }}>
                <View style={{
                  backgroundColor: COLORS.primary + '20',
                  borderRadius: 50,
                  padding: SPACING.sm,
                  marginRight: SPACING.md,
                }}>
                  <MaterialIcons 
                    name={getBankIcon(account.institution.code) as any}
                    size={24} 
                    color={COLORS.primary} 
                  />
                </View>
                
                <View style={{ flex: 1 }}>
                  <Text style={{ 
                    fontSize: 16, 
                    fontWeight: 'bold', 
                    color: COLORS.text 
                  }}>
                    {account.institution.name}
                  </Text>
                  <Text style={{ 
                    fontSize: 14, 
                    color: COLORS.textSecondary 
                  }}>
                    {account.account.agency ? `Agência ${account.account.agency} • ` : ''}Conta {account.account.number}
                  </Text>
                  <Text style={{ 
                    fontSize: 12, 
                    color: COLORS.textSecondary,
                    textTransform: 'capitalize'
                  }}>
                    {account.account.type}
                  </Text>
                </View>
              </View>

              <View style={{ 
                flexDirection: 'row', 
                justifyContent: 'space-between',
                alignItems: 'center' 
              }}>
                <View>
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>
                    Saldo Atual
                  </Text>
                  <Text style={{ 
                    fontSize: 18, 
                    fontWeight: 'bold', 
                    color: COLORS.text 
                  }}>
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(account.account.balance)}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
                  <TouchableOpacity
                    onPress={() => handleSync(account.id)}
                    disabled={isSyncing}
                    style={{
                      backgroundColor: COLORS.primary + '20',
                      borderRadius: 8,
                      paddingVertical: SPACING.sm,
                      paddingHorizontal: SPACING.md,
                    }}
                  >
                    <MaterialIcons 
                      name="sync" 
                      size={20} 
                      color={COLORS.primary} 
                    />
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={{
                      backgroundColor: COLORS.error + '20',
                      borderRadius: 8,
                      paddingVertical: SPACING.sm,
                      paddingHorizontal: SPACING.md,
                    }}
                  >
                    <MaterialIcons 
                      name="delete" 
                      size={20} 
                      color={COLORS.error} 
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {account.connection.lastSyncAt && (
                <Text style={{ 
                  fontSize: 12, 
                  color: COLORS.textSecondary,
                  marginTop: SPACING.sm,
                  fontStyle: 'italic'
                }}>
                  Última sincronização: {new Date(account.connection.lastSyncAt).toLocaleString('pt-BR')}
                </Text>
              )}
            </Card>
          ))
        ) : (
          <Card>
            <View style={{ alignItems: 'center', padding: SPACING.lg }}>
              <MaterialIcons 
                name="account-balance" 
                size={64} 
                color={COLORS.textSecondary} 
                style={{ marginBottom: SPACING.md }}
              />
              <Text style={{ 
                fontSize: 16, 
                color: COLORS.textSecondary,
                textAlign: 'center',
                marginBottom: SPACING.md 
              }}>
                Nenhuma conta bancária cadastrada
              </Text>
              <Button
                title="Adicionar Primeira Conta"
                onPress={() => setShowAddAccount(true)}
              />
            </View>
          </Card>
        )}

        <Card style={{ marginTop: SPACING.lg }}>
          <Text style={{ 
            fontSize: 16, 
            fontWeight: 'bold', 
            color: COLORS.text,
            marginBottom: SPACING.md 
          }}>
            Resumo das Contas
          </Text>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: COLORS.textSecondary }}>
              Total em Contas
            </Text>
            <Text style={{ 
              fontSize: 16, 
              fontWeight: 'bold', 
              color: COLORS.text 
            }}>
              {accounts ? new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL'
              }).format(accounts.reduce((sum, account) => sum + account.account.balance, 0)) : 'R$ 0,00'}
            </Text>
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};