import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING } from '@/utils/constants';

export const InvoiceListScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notas Fiscais</Text>
      <Text style={styles.subtitle}>Gerencie suas NF-e</Text>
    </View>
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
  },
});