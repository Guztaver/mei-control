import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '@/components/common/Card';
import { COLORS, SIZES, SPACING } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';

interface SummaryCardProps {
  title: string;
  amount: number;
  change?: number;
  changeType?: 'increase' | 'decrease' | 'neutral';
  icon?: string;
  color?: string;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  title,
  amount,
  change,
  changeType = 'neutral',
  icon,
  color = COLORS.primary,
}) => {
  const getChangeColor = () => {
    switch (changeType) {
      case 'increase':
        return COLORS.success;
      case 'decrease':
        return COLORS.error;
      default:
        return COLORS.textSecondary;
    }
  };

  const getChangeIcon = () => {
    switch (changeType) {
      case 'increase':
        return '↑';
      case 'decrease':
        return '↓';
      default:
        return '→';
    }
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {icon && <Text style={styles.icon}>{icon}</Text>}
      </View>
      <Text style={[styles.amount, { color }]}>{formatCurrency(amount)}</Text>
      {change !== undefined && (
        <View style={styles.changeContainer}>
          <Text style={[styles.change, { color: getChangeColor() }]}>
            {getChangeIcon()} {Math.abs(change)}%
          </Text>
          <Text style={styles.changeLabel}>vs mês anterior</Text>
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: SPACING.md,
    marginHorizontal: SPACING.xs,
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  title: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  icon: {
    fontSize: SIZES.medium,
  },
  amount: {
    fontSize: SIZES.xlarge,
    fontWeight: 'bold',
    marginBottom: SPACING.xs,
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  change: {
    fontSize: SIZES.small,
    fontWeight: '600',
    marginRight: SPACING.xs,
  },
  changeLabel: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
  },
});