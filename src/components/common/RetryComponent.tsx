import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { Button } from './Button';
import { Card } from './Card';
import { COLORS, getSpacing, isTablet } from '@/utils/responsive';

interface Props {
  title?: string;
  message?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  retryText?: string;
  dismissText?: string;
  showRetryButton?: boolean;
  showDismissButton?: boolean;
  icon?: keyof typeof MaterialIcons.glyphMap;
  type?: 'error' | 'network' | 'empty' | 'custom';
}

export const RetryComponent: React.FC<Props> = ({
  title,
  message,
  onRetry,
  onDismiss,
  retryText = 'Tentar Novamente',
  dismissText = 'Cancelar',
  showRetryButton = true,
  showDismissButton = false,
  icon,
  type = 'error',
}) => {
  const getDefaultTitle = (): string => {
    switch (type) {
      case 'network':
        return 'Sem Conexão';
      case 'empty':
        return 'Nenhum Dado';
      case 'error':
      default:
        return 'Ops! Algo deu errado';
    }
  };

  const getDefaultMessage = (): string => {
    switch (type) {
      case 'network':
        return 'Verifique sua conexão com a internet e tente novamente.';
      case 'empty':
        return 'Não encontramos dados para exibir no momento.';
      case 'error':
      default:
        return 'Ocorreu um erro inesperado. Tente novamente mais tarde.';
    }
  };

  const getDefaultIcon = (): keyof typeof MaterialIcons.glyphMap => {
    if (icon) return icon;

    switch (type) {
      case 'network':
        return 'wifi-off';
      case 'empty':
        return 'inbox';
      case 'error':
      default:
        return 'error-outline';
    }
  };

  const getIconColor = (): string => {
    switch (type) {
      case 'network':
        return COLORS.warning;
      case 'empty':
        return COLORS.textSecondary;
      case 'error':
      default:
        return COLORS.error;
    }
  };

  const displayTitle = title || getDefaultTitle();
  const displayMessage = message || getDefaultMessage();
  const displayIcon = getDefaultIcon();
  const iconColor = getIconColor();

  return (
    <Card style={styles.container}>
      <View style={styles.content}>
        <MaterialIcons
          name={displayIcon}
          size={isTablet() ? 64 : 48}
          color={iconColor}
          style={styles.icon}
        />

        <Text style={styles.title}>{displayTitle}</Text>

        <Text style={styles.message}>{displayMessage}</Text>

        <View style={styles.buttonContainer}>
          {showRetryButton && onRetry && (
            <Button
              title={retryText}
              onPress={onRetry}
              icon={<MaterialIcons name="refresh" size={20} color={COLORS.background} />}
              style={styles.retryButton}
            />
          )}

          {showDismissButton && onDismiss && (
            <TouchableOpacity
              style={styles.dismissButton}
              onPress={onDismiss}
            >
              <Text style={styles.dismissButtonText}>{dismissText}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Card>
  );
};

// Specialized components
export const NetworkError: React.FC<Omit<Props, 'type' | 'icon'>> = (props) => (
  <RetryComponent
    type="network"
    title="Sem Conexão com a Internet"
    message="Verifique sua conexão e tente novamente."
    retryText="Tentar Novamente"
    {...props}
  />
);

export const EmptyState: React.FC<Omit<Props, 'type' | 'showRetryButton'>> = (props) => (
  <RetryComponent
    type="empty"
    showRetryButton={false}
    {...props}
  />
);

export const ErrorState: React.FC<Omit<Props, 'type' | 'icon'>> = (props) => (
  <RetryComponent
    type="error"
    {...props}
  />
);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: getSpacing(2),
    margin: getSpacing(1),
  },
  content: {
    alignItems: 'center',
    maxWidth: 300,
  },
  icon: {
    marginBottom: getSpacing(1.5),
  },
  title: {
    fontSize: isTablet() ? 20 : 18,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: getSpacing(0.75),
  },
  message: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: isTablet() ? 24 : 20,
    marginBottom: getSpacing(2),
  },
  buttonContainer: {
    width: '100%',
    gap: getSpacing(1),
  },
  retryButton: {
    width: '100%',
  },
  dismissButton: {
    padding: getSpacing(1),
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dismissButtonText: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
});

export default RetryComponent;