import { Alert, Platform } from 'react-native';

export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';
export type ErrorCategory = 'network' | 'validation' | 'authentication' | 'permission' | 'business' | 'system' | 'ui';

export interface AppError {
  id: string;
  message: string;
  code?: string;
  severity: ErrorSeverity;
  category: ErrorCategory;
  timestamp: Date;
  stack?: string;
  context?: Record<string, any>;
  userAction?: string;
  retryable?: boolean;
}

export interface ErrorHandlingOptions {
  showAlert?: boolean;
  logToConsole?: boolean;
  logToService?: boolean;
  retryAction?: () => void;
  customMessage?: string;
}

class ErrorService {
  private static instance: ErrorService;
  private errorQueue: AppError[] = [];
  private maxQueueSize = 100;

  static getInstance(): ErrorService {
    if (!ErrorService.instance) {
      ErrorService.instance = new ErrorService();
    }
    return ErrorService.instance;
  }

  // Main error handling method
  handleError(
    error: Error | string | AppError,
    options: ErrorHandlingOptions = {}
  ): AppError {
    const appError = this.normalizeError(error);
    
    // Add to queue
    this.addToQueue(appError);

    // Log to console
    if (options.logToConsole !== false) {
      this.logToConsole(appError);
    }

    // Log to external service
    if (options.logToService !== false && !__DEV__) {
      this.logToService(appError);
    }

    // Show alert to user
    if (options.showAlert !== false) {
      this.showErrorAlert(appError, options);
    }

    return appError;
  }

  // Network error handling
  handleNetworkError(error: any, context?: Record<string, any>): AppError {
    const message = this.getNetworkErrorMessage(error);
    
    return this.handleError({
      id: this.generateErrorId(),
      message,
      code: error.code || 'NETWORK_ERROR',
      severity: 'medium',
      category: 'network',
      timestamp: new Date(),
      stack: error.stack,
      context: {
        ...context,
        url: error.config?.url,
        method: error.config?.method,
        status: error.response?.status,
      },
      retryable: true,
    });
  }

  // Validation error handling
  handleValidationError(message: string, field?: string): AppError {
    return this.handleError({
      id: this.generateErrorId(),
      message,
      code: 'VALIDATION_ERROR',
      severity: 'low',
      category: 'validation',
      timestamp: new Date(),
      context: { field },
      retryable: false,
    });
  }

  // Authentication error handling
  handleAuthError(error: any): AppError {
    const message = this.getAuthErrorMessage(error);
    
    return this.handleError({
      id: this.generateErrorId(),
      message,
      code: error.code || 'AUTH_ERROR',
      severity: 'high',
      category: 'authentication',
      timestamp: new Date(),
      stack: error.stack,
      retryable: false,
      userAction: 'Faça login novamente para continuar',
    });
  }

  // Business logic error handling
  handleBusinessError(message: string, context?: Record<string, any>): AppError {
    return this.handleError({
      id: this.generateErrorId(),
      message,
      code: 'BUSINESS_ERROR',
      severity: 'medium',
      category: 'business',
      timestamp: new Date(),
      context,
      retryable: false,
    });
  }

  // Permission error handling
  handlePermissionError(permission: string): AppError {
    return this.handleError({
      id: this.generateErrorId(),
      message: `Permissão necessária: ${permission}`,
      code: 'PERMISSION_ERROR',
      severity: 'high',
      category: 'permission',
      timestamp: new Date(),
      context: { permission },
      retryable: true,
      userAction: 'Conceda a permissão nas configurações do dispositivo',
    });
  }

  // System error handling
  handleSystemError(error: Error, context?: Record<string, any>): AppError {
    return this.handleError({
      id: this.generateErrorId(),
      message: 'Erro interno do sistema',
      code: 'SYSTEM_ERROR',
      severity: 'critical',
      category: 'system',
      timestamp: new Date(),
      stack: error.stack,
      context,
      retryable: false,
    });
  }

  // Get error queue
  getErrorQueue(): AppError[] {
    return [...this.errorQueue];
  }

  // Clear error queue
  clearErrorQueue(): void {
    this.errorQueue = [];
  }

  // Get errors by category
  getErrorsByCategory(category: ErrorCategory): AppError[] {
    return this.errorQueue.filter(error => error.category === category);
  }

  // Get errors by severity
  getErrorsBySeverity(severity: ErrorSeverity): AppError[] {
    return this.errorQueue.filter(error => error.severity === severity);
  }

  // Private methods
  private normalizeError(error: Error | string | AppError): AppError {
    if (typeof error === 'string') {
      return {
        id: this.generateErrorId(),
        message: error,
        severity: 'medium',
        category: 'system',
        timestamp: new Date(),
      };
    }

    if ('id' in error) {
      return error as AppError;
    }

    if (error instanceof Error) {
      return {
        id: this.generateErrorId(),
        message: error.message,
        severity: 'medium',
        category: 'system',
        timestamp: new Date(),
        stack: error.stack,
      };
    }

    return {
      id: this.generateErrorId(),
      message: 'Erro desconhecido',
      severity: 'medium',
      category: 'system',
      timestamp: new Date(),
    };
  }

  private addToQueue(error: AppError): void {
    this.errorQueue.unshift(error);
    
    if (this.errorQueue.length > this.maxQueueSize) {
      this.errorQueue = this.errorQueue.slice(0, this.maxQueueSize);
    }
  }

  private logToConsole(error: AppError): void {
    const logLevel = this.getLogLevel(error.severity);
    
    console[logLevel]('App Error:', {
      id: error.id,
      message: error.message,
      code: error.code,
      severity: error.severity,
      category: error.category,
      timestamp: error.timestamp,
      context: error.context,
      stack: error.stack,
    });
  }

  private logToService(error: AppError): void {
    // In a real app, send to error tracking service
    const errorData = {
      ...error,
      platform: Platform.OS,
      appVersion: '1.0.0', // Get from app config
      userAgent: Platform.select({
        ios: 'iOS',
        android: 'Android',
        default: 'Unknown',
      }),
    };

    console.log('Error sent to service:', errorData);
  }

  private showErrorAlert(error: AppError, options: ErrorHandlingOptions): void {
    const title = this.getAlertTitle(error.severity);
    const message = options.customMessage || error.message;
    
    if (error.retryable && options.retryAction) {
      Alert.alert(
        title,
        message,
        [
          {
            text: 'Cancelar',
            style: 'cancel',
          },
          {
            text: 'Tentar Novamente',
            onPress: options.retryAction,
          },
        ]
      );
    } else {
      const buttons = [{ text: 'OK' }];
      
      if (error.userAction) {
        buttons.unshift({
          text: error.userAction,
          onPress: () => {
            // Handle user action
          },
        });
      }
      
      Alert.alert(title, message, buttons);
    }
  }

  private getNetworkErrorMessage(error: any): string {
    if (!error.response) {
      return 'Sem conexão com a internet. Verifique sua conexão e tente novamente.';
    }

    const status = error.response.status;
    
    switch (status) {
      case 400:
        return 'Requisição inválida. Verifique os dados e tente novamente.';
      case 401:
        return 'Não autorizado. Faça login para continuar.';
      case 403:
        return 'Acesso negado. Você não tem permissão para esta ação.';
      case 404:
        return 'Recurso não encontrado.';
      case 429:
        return 'Muitas tentativas. Aguarde um momento e tente novamente.';
      case 500:
        return 'Erro no servidor. Tente novamente mais tarde.';
      case 502:
        return 'Servidor indisponível. Tente novamente em alguns minutos.';
      case 503:
        return 'Serviço temporariamente indisponível.';
      default:
        return 'Erro na comunicação com o servidor.';
    }
  }

  private getAuthErrorMessage(error: any): string {
    switch (error.code) {
      case 'auth/user-not-found':
        return 'Usuário não encontrado.';
      case 'auth/wrong-password':
        return 'Senha incorreta.';
      case 'auth/email-already-in-use':
        return 'E-mail já está em uso.';
      case 'auth/weak-password':
        return 'Senha muito fraca. Use uma senha mais forte.';
      case 'auth/invalid-email':
        return 'E-mail inválido.';
      case 'auth/user-disabled':
        return 'Conta desativada.';
      case 'auth/too-many-requests':
        return 'Muitas tentativas de login. Tente novamente mais tarde.';
      case 'TOKEN_EXPIRED':
        return 'Sua sessão expirou. Faça login novamente.';
      case 'INVALID_TOKEN':
        return 'Sessão inválida. Faça login novamente.';
      default:
        return 'Erro de autenticação. Tente novamente.';
    }
  }

  private getAlertTitle(severity: ErrorSeverity): string {
    switch (severity) {
      case 'low':
        return 'Aviso';
      case 'medium':
        return 'Atenção';
      case 'high':
        return 'Erro';
      case 'critical':
        return 'Erro Crítico';
      default:
        return 'Erro';
    }
  }

  private getLogLevel(severity: ErrorSeverity): 'log' | 'warn' | 'error' {
    switch (severity) {
      case 'low':
        return 'log';
      case 'medium':
        return 'warn';
      case 'high':
      case 'critical':
        return 'error';
      default:
        return 'error';
    }
  }

  private generateErrorId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

export default ErrorService;