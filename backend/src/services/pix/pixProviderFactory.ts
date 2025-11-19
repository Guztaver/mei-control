import { PixProvider } from './providers/baseProvider';
import { StarkBankProvider } from './providers/starkBankProvider';
import { MockPixProvider } from './providers/mockProvider';
import { PixConfig } from '@/services/config/pixConfig';

export class PixProviderFactory {
  private static providers: Map<string, PixProvider> = new Map();
  private static currentProvider: PixProvider | null = null;

  /**
   * Get the configured PIX provider
   */
  static async getProvider(): Promise<PixProvider> {
    if (this.currentProvider) {
      return this.currentProvider;
    }

    const config = PixConfig.getConfig();

    switch (config.provider) {
      case 'starkbank':
        this.currentProvider = await this.getOrCreateProvider('starkbank', () => new StarkBankProvider());
        break;

      case 'mock':
      default:
        this.currentProvider = await this.getOrCreateProvider('mock', () => new MockPixProvider());
        break;
    }

    return this.currentProvider!;
  }

  /**
   * Get provider by name (for testing or multiple providers)
   */
  static async getProviderByName(name: string): Promise<PixProvider> {
    switch (name) {
      case 'starkbank':
        return await this.getOrCreateProvider('starkbank', () => new StarkBankProvider());

      case 'mock':
        return await this.getOrCreateProvider('mock', () => new MockPixProvider());

      default:
        throw new Error(`Unknown provider: ${name}`);
    }
  }

  /**
   * Get all available providers
   */
  static getAvailableProviders(): string[] {
    return ['starkbank', 'mock'];
  }

  /**
   * Check if provider is available and configured
   */
  static async isProviderAvailable(name: string): Promise<boolean> {
    try {
      const provider = await this.getProviderByName(name);
      await provider.initialize();
      return await provider.healthCheck();
    } catch (error) {
      console.error(`Provider ${name} not available:`, error);
      return false;
    }
  }

  /**
   * Switch to a different provider
   */
  static async switchProvider(name: string): Promise<PixProvider> {
    const provider = await this.getProviderByName(name);
    await provider.initialize();

    // Validate the new provider is working
    const isHealthy = await provider.healthCheck();
    if (!isHealthy) {
      throw new Error(`Provider ${name} failed health check`);
    }

    this.currentProvider = provider;
    console.log(`Switched to PIX provider: ${name}`);

    return provider;
  }

  /**
   * Reset current provider (useful for testing)
   */
  static reset(): void {
    this.currentProvider = null;
    this.providers.clear();
  }

  /**
   * Get provider information
   */
  static async getProviderInfo(): Promise<{
    name: string;
    available: boolean;
    limits?: any;
  }> {
    try {
      const provider = await this.getProvider();
      const limits = await provider.getLimits();

      return {
        name: provider.getProviderName(),
        available: await provider.healthCheck(),
        limits,
      };
    } catch (error) {
      return {
        name: 'Unknown',
        available: false,
      };
    }
  }

  private static async getOrCreateProvider<T extends PixProvider>(
    name: string,
    factory: () => T
  ): Promise<T> {
    let provider = this.providers.get(name) as T;

    if (!provider) {
      provider = factory();
      await provider.initialize();
      this.providers.set(name, provider);
    }

    return provider;
  }
}