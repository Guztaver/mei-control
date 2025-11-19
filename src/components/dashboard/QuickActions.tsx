import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { Card } from '@/components/common/Card';
import { Text } from 'react-native';
import { COLORS, SIZES, SPACING } from '@/utils/constants';
import { useNavigation } from '@react-navigation/native';
import { CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainTabParamList, TransactionStackParamList } from '@/navigation/types';

interface QuickAction {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  screen: keyof MainTabParamList;
  params?: any;
}

export const QuickActions: React.FC = () => {
  const navigation = useNavigation<
    CompositeNavigationProp<
      BottomTabNavigationProp<MainTabParamList>,
      NativeStackNavigationProp<TransactionStackParamList>
    >
  >();

  const quickActions: QuickAction[] = [
    {
      id: 'add-income',
      title: 'Adicionar Receita',
      description: 'Registre suas entradas',
      icon: '💰',
      color: COLORS.success,
      screen: 'Transactions',
      params: { type: 'income' },
    },
    {
      id: 'add-expense',
      title: 'Adicionar Despesa',
      description: 'Controle seus gastos',
      icon: '💳',
      color: COLORS.error,
      screen: 'Transactions',
      params: { type: 'expense' },
    },
    {
      id: 'generate-invoice',
      title: 'Gerar NF-e',
      description: 'Emita nota fiscal',
      icon: '🧾',
      color: COLORS.primary,
      screen: 'Invoices',
    },
    {
      id: 'calculate-tax',
      title: 'Calcular DAS',
      description: 'Veja seus impostos',
      icon: '🧮',
      color: COLORS.warning,
      screen: 'Invoices',
    },
  ];

  const handleActionPress = (action: QuickAction) => {
    if (action.screen === 'Transactions' && action.params) {
      // Navigate to add transaction screen
      (navigation as any).navigate('Transactions', {
        screen: 'AddTransaction',
        params: action.params,
      });
    } else {
      navigation.navigate(action.screen);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ações Rápidas</Text>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {quickActions.map((action) => (
          <TouchableOpacity
            key={action.id}
            onPress={() => handleActionPress(action)}
            activeOpacity={0.8}
          >
            <Card style={StyleSheet.flatten([styles.actionCard, { borderLeftColor: action.color }])}>
              <Text style={styles.icon}>{action.icon}</Text>
              <Text style={styles.actionTitle}>{action.title}</Text>
              <Text style={styles.actionDescription}>{action.description}</Text>
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.md,
  },
  actionCard: {
    width: 160,
    padding: SPACING.md,
    borderLeftWidth: 4,
    marginRight: SPACING.sm,
  },
  icon: {
    fontSize: 32,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  actionTitle: {
    fontSize: SIZES.medium,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  actionDescription: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
});