import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import ErrorService, { AppError, ErrorHandlingOptions } from '@/services/errorService';

export const useErrorHandler = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const errorService = ErrorService.getInstance();

  const handleError = useCallback((
    error: Error | string | AppError,
    options: ErrorHandlingOptions = {}
  ) => {
    const appError = errorService.handleError(error, options);
    setError(appError);
    return appError;
  }, [errorService]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleAsyncOperation = useCallback(async <T>(
    operation: () => Promise<T>,
    options: ErrorHandlingOptions = {}
  ): Promise<T | null> => {
    setIsLoading(true);
    clearError();

    try {
      const result = await operation();
      setIsLoading(false);
      return result;
    } catch (err) {
      const appError = handleError(err as Error, {
        showAlert: true,
        logToService: true,
        ...options,
      });
      setIsLoading(false);
      return null;
    }
  }, [handleError, clearError]);

  const handleNetworkError = useCallback((
    error: any,
    context?: Record<string, any>
  ) => {
    return errorService.handleNetworkError(error, context);
  }, [errorService]);

  const handleValidationError = useCallback((
    message: string,
    field?: string
  ) => {
    return errorService.handleValidationError(message, field);
  }, [errorService]);

  const handleAuthError = useCallback((error: any) => {
    return errorService.handleAuthError(error);
  }, [errorService]);

  const handleBusinessError = useCallback((
    message: string,
    context?: Record<string, any>
  ) => {
    return errorService.handleBusinessError(message, context);
  }, [errorService]);

  const handlePermissionError = useCallback((permission: string) => {
    return errorService.handlePermissionError(permission);
  }, [errorService]);

  const handleSystemError = useCallback((
    error: Error,
    context?: Record<string, any>
  ) => {
    return errorService.handleSystemError(error, context);
  }, [errorService]);

  const showErrorDialog = useCallback((
    title: string,
    message: string,
    onRetry?: () => void
  ) => {
    if (onRetry) {
      Alert.alert(
        title,
        message,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Tentar Novamente', onPress: onRetry }
        ]
      );
    } else {
      Alert.alert(title, message, [{ text: 'OK' }]);
    }
  }, []);

  const showRetryDialog = useCallback((
    message: string,
    onRetry: () => void,
    title: string = 'Erro'
  ) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Tentar Novamente', onPress: onRetry }
      ]
    );
  }, []);

  const getErrorQueue = useCallback(() => {
    return errorService.getErrorQueue();
  }, [errorService]);

  const clearErrorQueue = useCallback(() => {
    errorService.clearErrorQueue();
  }, [errorService]);

  return {
    // State
    isLoading,
    error,
    
    // Error handling methods
    handleError,
    clearError,
    handleAsyncOperation,
    
    // Specific error types
    handleNetworkError,
    handleValidationError,
    handleAuthError,
    handleBusinessError,
    handlePermissionError,
    handleSystemError,
    
    // UI helpers
    showErrorDialog,
    showRetryDialog,
    
    // Queue management
    getErrorQueue,
    clearErrorQueue,
  };
};

export default useErrorHandler;