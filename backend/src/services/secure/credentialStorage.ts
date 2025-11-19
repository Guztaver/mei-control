import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

export interface SecureCredential {
  id: string;
  name: string;
  provider: string;
  encryptedData: string;
  iv: string;
  salt: string;
  createdAt: Date;
  updatedAt: Date;
}

export class CredentialStorage {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly KEY_LENGTH = 32;
  private static readonly IV_LENGTH = 16;
  private static readonly SALT_LENGTH = 32;
  private static readonly TAG_LENGTH = 16;

  /**
   * Encrypt sensitive credential data
   */
  static async encrypt(data: any, masterKey: string): Promise<{
    encrypted: string;
    iv: string;
    salt: string;
    tag: string;
  }> {
    const salt = randomBytes(this.SALT_LENGTH);
    const iv = randomBytes(this.IV_LENGTH);

    // Derive key from master key and salt
    const key = (await scryptAsync(masterKey, salt, this.KEY_LENGTH)) as Buffer;

    const cipher = createCipheriv(this.ALGORITHM, key, iv);

    const jsonString = JSON.stringify(data);
    let encrypted = cipher.update(jsonString, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const tag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('hex'),
      salt: salt.toString('hex'),
      tag: tag.toString('hex'),
    };
  }

  /**
   * Decrypt sensitive credential data
   */
  static async decrypt(
    encrypted: string,
    iv: string,
    salt: string,
    tag: string,
    masterKey: string
  ): Promise<any> {
    const key = (await scryptAsync(masterKey, Buffer.from(salt, 'hex'), this.KEY_LENGTH)) as Buffer;

    const decipher = createDecipheriv(this.ALGORITHM, key, Buffer.from(iv, 'hex'));
    decipher.setAuthTag(Buffer.from(tag, 'hex'));

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return JSON.parse(decrypted);
  }

  /**
   * Validate credential format
   */
  static validateCredential(credential: any, provider: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    switch (provider) {
      case 'starkbank':
        if (!credential.projectId) errors.push('Project ID is required');
        if (!credential.privateKey) errors.push('Private key is required');
        if (credential.privateKey && !credential.privateKey.includes('BEGIN EC PRIVATE KEY')) {
          errors.push('Invalid private key format');
        }
        break;

      default:
        errors.push(`Unknown provider: ${provider}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Generate a secure key for encryption
   */
  static generateSecureKey(length: number = 64): string {
    return randomBytes(length).toString('hex');
  }

  /**
   * Hash sensitive data for comparison (not for encryption)
   */
  static async hash(data: string, salt?: string): Promise<{ hash: string; salt: string }> {
    const dataSalt = salt ? Buffer.from(salt, 'hex') : randomBytes(this.SALT_LENGTH);
    const hash = await scryptAsync(data, dataSalt, this.KEY_LENGTH);

    return {
      hash: hash.toString('hex'),
      salt: dataSalt.toString('hex'),
    };
  }

  /**
   * Verify hash against data
   */
  static async verifyHash(data: string, hash: string, salt: string): Promise<boolean> {
    const { hash: computedHash } = await this.hash(data, salt);
    return computedHash === hash;
  }

  /**
   * Redact sensitive information for logging
   */
  static redactSensitive(data: any): any {
    const redacted = { ...data };

    const sensitiveFields = [
      'privateKey',
      'password',
      'token',
      'secret',
      'apiKey',
      'accessKey',
      'secretKey',
    ];

    for (const field of sensitiveFields) {
      if (redacted[field]) {
        const value = redacted[field];
        if (typeof value === 'string' && value.length > 8) {
          redacted[field] = value.substring(0, 4) + '***' + value.substring(value.length - 4);
        } else {
          redacted[field] = '***REDACTED***';
        }
      }
    }

    return redacted;
  }
}

/**
 * In-memory credential store for development
 * In production, this should be replaced with a secure database
 */
export class CredentialStore {
  private static credentials: Map<string, SecureCredential> = new Map();
  private static masterKey: string = process.env.CREDENTIAL_MASTER_KEY || 'default-master-key';

  /**
   * Store encrypted credential
   */
  static async storeCredential(
    name: string,
    provider: string,
    data: any
  ): Promise<SecureCredential> {
    const validation = CredentialStorage.validateCredential(data, provider);
    if (!validation.isValid) {
      throw new Error(`Invalid credential: ${validation.errors.join(', ')}`);
    }

    const encrypted = await CredentialStorage.encrypt(data, this.masterKey);

    const credential: SecureCredential = {
      id: randomBytes(16).toString('hex'),
      name,
      provider,
      encryptedData: encrypted.encrypted,
      iv: encrypted.iv,
      salt: encrypted.salt,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.credentials.set(credential.id, credential);
    return credential;
  }

  /**
   * Retrieve and decrypt credential
   */
  static async getCredential(id: string): Promise<any | null> {
    const credential = this.credentials.get(id);
    if (!credential) return null;

    try {
      return await CredentialStorage.decrypt(
        credential.encryptedData,
        credential.iv,
        credential.salt,
        this.masterKey
      );
    } catch (error) {
      console.error('Failed to decrypt credential:', error);
      return null;
    }
  }

  /**
   * List all credentials (without sensitive data)
   */
  static listCredentials(): Array<{ id: string; name: string; provider: string; createdAt: Date }> {
    return Array.from(this.credentials.values()).map(cred => ({
      id: cred.id,
      name: cred.name,
      provider: cred.provider,
      createdAt: cred.createdAt,
    }));
  }

  /**
   * Delete credential
   */
  static deleteCredential(id: string): boolean {
    return this.credentials.delete(id);
  }

  /**
   * Update credential
   */
  static async updateCredential(id: string, data: any): Promise<SecureCredential | null> {
    const existing = this.credentials.get(id);
    if (!existing) return null;

    const validation = CredentialStorage.validateCredential(data, existing.provider);
    if (!validation.isValid) {
      throw new Error(`Invalid credential: ${validation.errors.join(', ')}`);
    }

    const encrypted = await CredentialStorage.encrypt(data, this.masterKey);

    const updated: SecureCredential = {
      ...existing,
      encryptedData: encrypted.encrypted,
      iv: encrypted.iv,
      salt: encrypted.salt,
      updatedAt: new Date(),
    };

    this.credentials.set(id, updated);
    return updated;
  }
}