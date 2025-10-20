import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING } from '@/utils/constants';

export const AddInvoiceScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nova NF-e</Text>
      <Text style={styles.subtitle}>Emita uma nota fiscal</Text>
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