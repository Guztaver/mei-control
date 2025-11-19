import { env } from '@/utils/env';

export interface PixProviderConfig {
  provider: 'starkbank' | 'mock';
  environment: 'sandbox' | 'production';
  credentials: {
    starkbank?: {
      projectId: string;
      privateKey: string;
      webhookUrl: string;
    };
  };
  webhook: {
    secret: string;
  };
  limits: {
    maxAmount: number;
    dailyLimit: number;
    monthlyLimit: number;
  };
}

export class PixConfig {
  private static config: PixProviderConfig;

  static getConfig(): PixProviderConfig {
    if (!this.config) {
      this.config = this.loadConfig();
    }
    return this.config;
  }

  private static loadConfig(): PixProviderConfig {
    const provider = (env.PIX_PROVIDER || 'mock') as 'starkbank' | 'mock';
    const environment = (env.PIX_ENVIRONMENT || 'sandbox') as 'sandbox' | 'production';

    const baseConfig = {
      provider,
      environment,
      webhook: {
        secret: env.PIX_WEBHOOK_SECRET || 'default-webhook-secret',
      },
      limits: {
        maxAmount: environment === 'production' ? 50000 : 10000,
        dailyLimit: environment === 'production' ? 20000 : 5000,
        monthlyLimit: environment === 'production' ? 100000 : 20000,
      },
    };

    if (provider === 'starkbank' && env.STARKBANK_PROJECT_ID && env.STARKBANK_PRIVATE_KEY) {
      return {
        ...baseConfig,
        credentials: {
          starkbank: {
            projectId: env.STARKBANK_PROJECT_ID,
            privateKey: env.STARKBANK_PRIVATE_KEY.replace(/\\n/g, '\n'),
            webhookUrl: env.STARKBANK_WEBHOOK_URL || 'http://localhost:3001/webhooks/pix',
          },
        },
      };
    }

    return {
      ...baseConfig,
      credentials: {},
    };
  }

  static isProduction(): boolean {
    return this.getConfig().environment === 'production';
  }

  static isStarkBankEnabled(): boolean {
    const config = this.getConfig();
    return config.provider === 'starkbank' && !!config.credentials.starkbank;
  }

  static getWebhookUrl(): string {
    const config = this.getConfig();
    return config.credentials.starkbank?.webhookUrl || '';
  }

  static getWebhookSecret(): string {
    return this.getConfig().webhook.secret;
  }

  static validateConfig(): { isValid: boolean; errors: string[] } {
    const config = this.getConfig();
    const errors: string[] = [];

    if (config.provider === 'starkbank') {
      if (!config.credentials.starkbank) {
        errors.push('StarkBank credentials not configured');
      } else {
        if (!config.credentials.starkbank.projectId) {
          errors.push('StarkBank Project ID not configured');
        }
        if (!config.credentials.starkbank.privateKey) {
          errors.push('StarkBank Private Key not configured');
        }
        if (!config.credentials.starkbank.webhookUrl) {
          errors.push('StarkBank Webhook URL not configured');
        }
      }
    }

    if (!config.webhook.secret) {
      errors.push('PIX webhook secret not configured');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}