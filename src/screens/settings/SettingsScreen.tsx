import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS, SPACING, BUSINESS_CATEGORIES, BRAZILIAN_STATES } from '@/utils/constants';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { RootState, AppDispatch } from '@/store';
import {
  updateTheme,
  updateLanguage,
  updateCurrency,
  updateNotifications,
  updateDashboardPreferences,
  updateTransactionPreferences,
  updatePrivacyPreferences,
  updateBusinessPreferences,
  resetPreferences,
} from '@/store/slices/preferencesSlice';
import { useUpdatePreferencesMutation } from '@/store/api/preferencesApi';
import LocalDataService from '@/services/localDataService';

export const SettingsScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const preferences = useSelector((state: RootState) => state.preferences);
  const [updatePreferences] = useUpdatePreferencesMutation();

  const [showBusinessSettings, setShowBusinessSettings] = useState(false);

  const handlePreferenceUpdate = async (updates: any) => {
    try {
      await updatePreferences(updates).unwrap();
      Object.entries(updates).forEach(([key, value]) => {
        if (key === 'theme') dispatch(updateTheme(value as any));
        else if (key === 'language') dispatch(updateLanguage(value as any));
        else if (key === 'currency') dispatch(updateCurrency(value as any));
        else if (key === 'notifications') dispatch(updateNotifications(value as any));
        else if (key === 'dashboard') dispatch(updateDashboardPreferences(value as any));
        else if (key === 'transactions') dispatch(updateTransactionPreferences(value as any));
        else if (key === 'privacy') dispatch(updatePrivacyPreferences(value as any));
        else if (key === 'business') dispatch(updateBusinessPreferences(value as any));
      });
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar as preferências.');
    }
  };

  const handleResetPreferences = () => {
    Alert.alert(
      'Redefinir Configurações',
      'Tem certeza que deseja redefinir todas as configurações para o padrão?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Redefinir',
          style: 'destructive',
          onPress: async () => {
            try {
              dispatch(resetPreferences());
              Alert.alert('Sucesso', 'Configurações redefinidas com sucesso.');
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível redefinir as configurações.');
            }
          },
        },
      ]
    );
  };

  const handleClearData = () => {
    Alert.alert(
      'Limpar Todos os Dados',
      'Tem certeza que deseja apagar TODOS os dados (transações, notas, etc)? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar Tudo',
          style: 'destructive',
          onPress: async () => {
            try {
              await LocalDataService.getInstance().clearAllData();
              Alert.alert(
                'Sucesso',
                'Todos os dados foram apagados. O aplicativo será reiniciado.',
                [{ text: 'OK', onPress: () => dispatch(resetPreferences()) }]
              );
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível limpar os dados.');
            }
          },
        },
      ]
    );
  };

  const SettingItem = ({
    title,
    subtitle,
    value,
    onToggle,
    onPress
  }: {
    title: string;
    subtitle?: string;
    value?: boolean;
    onToggle?: (value: boolean) => void;
    onPress?: () => void;
  }) => (
    <View style={styles.settingItem}>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {onToggle ? (
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: COLORS.border, true: COLORS.primary }}
          thumbColor={COLORS.white}
        />
      ) : onPress ? (
        <TouchableOpacity onPress={onPress} style={styles.settingButton}>
          <Text style={styles.settingButtonText}>Configurar</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Configurações</Text>
      <Text style={styles.subtitle}>Gerencie suas preferências</Text>

      {/* Appearance Settings */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Aparência</Text>

        <SettingItem
          title="Tema"
          subtitle="Escolha o tema do aplicativo"
          onPress={() => {
            Alert.alert(
              'Tema',
              'Escolha o tema',
              [
                { text: 'Claro', onPress: () => handlePreferenceUpdate({ theme: 'light' }) },
                { text: 'Escuro', onPress: () => handlePreferenceUpdate({ theme: 'dark' }) },
                { text: 'Sistema', onPress: () => handlePreferenceUpdate({ theme: 'system' }) },
                { text: 'Cancelar', style: 'cancel' },
              ]
            );
          }}
        />

        <SettingItem
          title="Idioma"
          subtitle="Português (Brasil)"
          onPress={() => {
            Alert.alert(
              'Idioma',
              'Escolha o idioma',
              [
                { text: 'Português (BR)', onPress: () => handlePreferenceUpdate({ language: 'pt-BR' }) },
                { text: 'English (US)', onPress: () => handlePreferenceUpdate({ language: 'en-US' }) },
                { text: 'Cancelar', style: 'cancel' },
              ]
            );
          }}
        />

        <SettingItem
          title="Moeda"
          subtitle="Real Brasileiro (R$)"
          onPress={() => {
            Alert.alert(
              'Moeda',
              'Escolha a moeda',
              [
                { text: 'Real (R$)', onPress: () => handlePreferenceUpdate({ currency: 'BRL' }) },
                { text: 'Dólar ($)', onPress: () => handlePreferenceUpdate({ currency: 'USD' }) },
                { text: 'Euro (€)', onPress: () => handlePreferenceUpdate({ currency: 'EUR' }) },
                { text: 'Cancelar', style: 'cancel' },
              ]
            );
          }}
        />
      </Card>

      {/* Notification Settings */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Notificações</Text>

        <SettingItem
          title="Notificações"
          subtitle="Receber notificações do aplicativo"
          value={preferences.notifications.enabled}
          onToggle={(value) => handlePreferenceUpdate({
            notifications: { ...preferences.notifications, enabled: value }
          })}
        />

        <SettingItem
          title="Lembretes de Impostos"
          subtitle="Alertas sobre vencimento do DAS"
          value={preferences.notifications.taxReminders}
          onToggle={(value) => handlePreferenceUpdate({
            notifications: { ...preferences.notifications, taxReminders: value }
          })}
        />

        <SettingItem
          title="Alertas de Saldo Baixo"
          subtitle="Avisos quando o saldo estiver baixo"
          value={preferences.notifications.lowBalanceAlerts}
          onToggle={(value) => handlePreferenceUpdate({
            notifications: { ...preferences.notifications, lowBalanceAlerts: value }
          })}
        />

        <SettingItem
          title="Relatórios Mensais"
          subtitle="Resumo financeiro mensal"
          value={preferences.notifications.monthlyReports}
          onToggle={(value) => handlePreferenceUpdate({
            notifications: { ...preferences.notifications, monthlyReports: value }
          })}
        />
      </Card>

      {/* Dashboard Settings */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Dashboard</Text>

        <SettingItem
          title="Período Padrão"
          subtitle="Mês"
          onPress={() => {
            Alert.alert(
              'Período Padrão',
              'Escolha o período padrão',
              [
                {
                  text: 'Mês', onPress: () => handlePreferenceUpdate({
                    dashboard: { ...preferences.dashboard, defaultPeriod: 'month' }
                  })
                },
                {
                  text: 'Trimestre', onPress: () => handlePreferenceUpdate({
                    dashboard: { ...preferences.dashboard, defaultPeriod: 'quarter' }
                  })
                },
                {
                  text: 'Ano', onPress: () => handlePreferenceUpdate({
                    dashboard: { ...preferences.dashboard, defaultPeriod: 'year' }
                  })
                },
                { text: 'Cancelar', style: 'cancel' },
              ]
            );
          }}
        />

        <SettingItem
          title="Mostrar Gráficos"
          subtitle="Exibir gráficos no dashboard"
          value={preferences.dashboard.showCharts}
          onToggle={(value) => handlePreferenceUpdate({
            dashboard: { ...preferences.dashboard, showCharts: value }
          })}
        />

        <SettingItem
          title="Ações Rápidas"
          subtitle="Mostrar botões de ações rápidas"
          value={preferences.dashboard.showQuickActions}
          onToggle={(value) => handlePreferenceUpdate({
            dashboard: { ...preferences.dashboard, showQuickActions: value }
          })}
        />
      </Card>

      {/* Transaction Settings */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Transações</Text>

        <SettingItem
          title="Visualização Padrão"
          subtitle="Lista"
          onPress={() => {
            Alert.alert(
              'Visualização Padrão',
              'Escolha a visualização',
              [
                {
                  text: 'Lista', onPress: () => handlePreferenceUpdate({
                    transactions: { ...preferences.transactions, defaultView: 'list' }
                  })
                },
                {
                  text: 'Grade', onPress: () => handlePreferenceUpdate({
                    transactions: { ...preferences.transactions, defaultView: 'grid' }
                  })
                },
                { text: 'Cancelar', style: 'cancel' },
              ]
            );
          }}
        />

        <SettingItem
          title="Auto Categorizar"
          subtitle="Categorizar transações automaticamente"
          value={preferences.transactions.autoCategorize}
          onToggle={(value) => handlePreferenceUpdate({
            transactions: { ...preferences.transactions, autoCategorize: value }
          })}
        />

        <SettingItem
          title="Mostrar Categorias"
          subtitle="Exibir categorias nas transações"
          value={preferences.transactions.showCategories}
          onToggle={(value) => handlePreferenceUpdate({
            transactions: { ...preferences.transactions, showCategories: value }
          })}
        />
      </Card>

      {/* Privacy Settings */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Privacidade</Text>

        <SettingItem
          title="Autenticação Biométrica"
          subtitle="Usar impressão digital ou Face ID"
          value={preferences.privacy.biometricAuth}
          onToggle={(value) => handlePreferenceUpdate({
            privacy: { ...preferences.privacy, biometricAuth: value }
          })}
        />

        <SettingItem
          title="Análise de Dados"
          subtitle="Compartilhar dados anônimos para melhorias"
          value={preferences.privacy.dataAnalytics}
          onToggle={(value) => handlePreferenceUpdate({
            privacy: { ...preferences.privacy, dataAnalytics: value }
          })}
        />

        <SettingItem
          title="Relatórios de Erros"
          subtitle="Enviar relatórios de falhas automaticamente"
          value={preferences.privacy.crashReporting}
          onToggle={(value) => handlePreferenceUpdate({
            privacy: { ...preferences.privacy, crashReporting: value }
          })}
        />
      </Card>

      {/* Business Settings */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Informações do Negócio</Text>

        <SettingItem
          title="Categoria do Negócio"
          subtitle={preferences.business.category || 'Não definida'}
          onPress={() => {
            Alert.alert(
              'Categoria do Negócio',
              'Escolha a categoria',
              (BUSINESS_CATEGORIES.map(category => ({
                text: category,
                onPress: () => handlePreferenceUpdate({
                  business: { ...preferences.business, category }
                })
              })) as any[]).concat([{ text: 'Cancelar', style: 'cancel' }])
            );
          }}
        />

        <SettingItem
          title="Regime Tributário"
          subtitle={preferences.business.taxRegime}
          onPress={() => {
            Alert.alert(
              'Regime Tributário',
              'Escolha o regime',
              [
                {
                  text: 'MEI', onPress: () => handlePreferenceUpdate({
                    business: { ...preferences.business, taxRegime: 'MEI' }
                  })
                },
                {
                  text: 'Simples Nacional', onPress: () => handlePreferenceUpdate({
                    business: { ...preferences.business, taxRegime: 'Simples Nacional' }
                  })
                },
                {
                  text: 'Lucro Presumido', onPress: () => handlePreferenceUpdate({
                    business: { ...preferences.business, taxRegime: 'Lucro Presumido' }
                  })
                },
                { text: 'Cancelar', style: 'cancel' },
              ]
            );
          }}
        />

        <SettingItem
          title="Estado"
          subtitle={preferences.business.state || 'Não definido'}
          onPress={() => {
            Alert.alert(
              'Estado',
              'Escolha o estado',
              (BRAZILIAN_STATES.map(state => ({
                text: state,
                onPress: () => handlePreferenceUpdate({
                  business: { ...preferences.business, state }
                })
              })) as any[]).concat([{ text: 'Cancelar', style: 'cancel' }])
            );
          }}
        />
      </Card>

      {/* Reset Settings */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Redefinir</Text>

        <Button
          title="Redefinir Configurações"
          onPress={handleResetPreferences}
          style={styles.resetButton}
          variant="outline"
        />

        <Button
          title="Limpar Todos os Dados"
          onPress={handleClearData}
          style={styles.resetButton}
          variant="outline"
          textStyle={{ color: COLORS.error }}
        />
      </Card>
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
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  settingSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  settingButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: 6,
  },
  settingButtonText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
  },
  resetButton: {
    marginTop: SPACING.md,
  },
});