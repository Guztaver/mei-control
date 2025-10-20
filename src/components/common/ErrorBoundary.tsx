import React, { Component, ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS } from '@/utils/constants';
import { getSpacing, isTablet } from '@/utils/responsive';

import { Button } from './Button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo,
    });

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Log to external service in production
    if (__DEV__ === false) {
      this.logErrorToService(error, errorInfo);
    }
  }

  private logErrorToService = (error: Error, errorInfo: React.ErrorInfo) => {
    // In a real app, you would send this to a service like Sentry, LogRocket, etc.
    const errorData = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
    };

    console.log('Error logged to service:', errorData);
  };

  private handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  private handleReload = () => {
    // In React Native, you might use Updates.reloadAsync() from expo-updates
    // For now, we'll just retry
    this.handleRetry();
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={styles.container}>
          <View style={styles.content}>
            <Text style={styles.errorIcon}>⚠️</Text>
            
            <Text style={styles.title}>Ops! Algo deu errado</Text>
            
            <Text style={styles.message}>
              Ocorreu um erro inesperado no aplicativo. Nossa equipe foi notificada e estamos trabalhando para resolver.
            </Text>

            {__DEV__ && this.state.error && (
              <View style={styles.errorDetails}>
                <Text style={styles.errorTitle}>Detalhes do Erro (Modo Desenvolvimento):</Text>
                <Text style={styles.errorText}>
                  {this.state.error.toString()}
                </Text>
                {this.state.errorInfo && (
                  <Text style={styles.errorStack}>
                    {this.state.errorInfo.componentStack}
                  </Text>
                )}
              </View>
            )}

            <View style={styles.buttonContainer}>
              <Button
                title="Tentar Novamente"
                onPress={this.handleRetry}
                style={styles.retryButton}
              />
              
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={this.handleReload}
              >
                <Text style={styles.secondaryButtonText}>Recarregar Aplicativo</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: getSpacing(2),
  },
  content: {
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: getSpacing(1),
  },
  title: {
    fontSize: isTablet() ? 24 : 20,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: getSpacing(1.5),
    marginBottom: getSpacing(1),
    textAlign: 'center',
  },
  message: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: isTablet() ? 24 : 20,
    marginBottom: getSpacing(2),
  },
  errorDetails: {
    width: '100%',
    backgroundColor: '#FFF3F3',
    padding: getSpacing(1),
    borderRadius: 8,
    marginBottom: getSpacing(2),
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  errorTitle: {
    fontSize: isTablet() ? 14 : 12,
    fontWeight: '600',
    color: COLORS.error,
    marginBottom: getSpacing(0.5),
  },
  errorText: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.text,
    fontFamily: 'monospace',
    marginBottom: getSpacing(0.5),
  },
  errorStack: {
    fontSize: isTablet() ? 10 : 8,
    color: COLORS.textSecondary,
    fontFamily: 'monospace',
  },
  buttonContainer: {
    width: '100%',
    gap: getSpacing(1),
  },
  retryButton: {
    width: '100%',
  },
  secondaryButton: {
    padding: getSpacing(1),
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  secondaryButtonText: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
});

export default ErrorBoundary;