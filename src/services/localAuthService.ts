import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, AuthResponse } from '@/types/auth';

interface StoredUser {
  id: string;
  email: string;
  name: string;
  phone?: string;
  cnpj?: string;
  subscriptionStatus: string;
  createdAt: string;
  updatedAt: string;
}

class LocalAuthService {
  private static instance: LocalAuthService;
  private readonly USER_KEY = 'current_user';
  private readonly TOKEN_KEY = 'auth_token';

  static getInstance(): LocalAuthService {
    if (!LocalAuthService.instance) {
      LocalAuthService.instance = new LocalAuthService();
    }
    return LocalAuthService.instance;
  }

  // Fake login - accepts any email/password
  async login(email: string, password: string): Promise<AuthResponse> {
    // Generate a mock user based on the email
    const mockUser: StoredUser = {
      id: this.generateUserId(),
      email: email.toLowerCase(),
      name: this.extractNameFromEmail(email),
      phone: '',
      cnpj: '',
      subscriptionStatus: 'trial',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Generate a fake token
    const token = this.generateFakeToken();

    // Store user data and token locally
    await AsyncStorage.setItem(this.USER_KEY, JSON.stringify(mockUser));
    await AsyncStorage.setItem(this.TOKEN_KEY, token);

    return {
      user: mockUser as User,
      token,
      refreshToken: token, // Use same token as refresh token for simplicity
    };
  }

  // Fake register - accepts any data
  async register(userData: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    cnpj?: string;
  }): Promise<AuthResponse> {
    const mockUser: StoredUser = {
      id: this.generateUserId(),
      email: userData.email.toLowerCase(),
      name: userData.name,
      phone: userData.phone || '',
      cnpj: userData.cnpj || '',
      subscriptionStatus: 'trial',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const token = this.generateFakeToken();

    // Store user data and token locally
    await AsyncStorage.setItem(this.USER_KEY, JSON.stringify(mockUser));
    await AsyncStorage.setItem(this.TOKEN_KEY, token);

    return {
      user: mockUser as User,
      token,
      refreshToken: token, // Use same token as refresh token for simplicity
    };
  }

  // Get current user from storage
  async getCurrentUser(): Promise<User | null> {
    try {
      const storedUser = await AsyncStorage.getItem(this.USER_KEY);
      if (storedUser) {
        return JSON.parse(storedUser) as User;
      }
      return null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  // Get current token from storage
  async getCurrentToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(this.TOKEN_KEY);
    } catch (error) {
      console.error('Error getting current token:', error);
      return null;
    }
  }

  // Check if user is authenticated
  async isAuthenticated(): Promise<boolean> {
    const user = await this.getCurrentUser();
    const token = await this.getCurrentToken();
    return !!(user && token);
  }

  // Logout - clear stored data
  async logout(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.USER_KEY);
      await AsyncStorage.removeItem(this.TOKEN_KEY);
    } catch (error) {
      console.error('Error during logout:', error);
    }
  }

  // Update user profile locally
  async updateUser(userData: Partial<User>): Promise<User | null> {
    try {
      const currentUser = await this.getCurrentUser();
      if (!currentUser) {
        return null;
      }

      const updatedUser: User = {
        ...currentUser,
        ...userData,
        updatedAt: new Date().toISOString(),
      };

      await AsyncStorage.setItem(this.USER_KEY, JSON.stringify(updatedUser));
      return updatedUser;
    } catch (error) {
      console.error('Error updating user:', error);
      return null;
    }
  }

  // Generate a fake user ID
  private generateUserId(): string {
    return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Generate a fake JWT-like token
  private generateFakeToken(): string {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({
      id: this.generateUserId(),
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 days
    }));
    const signature = btoa('fake_signature');
    return `${header}.${payload}.${signature}`;
  }

  // Extract name from email for mock user
  private extractNameFromEmail(email: string): string {
    const localPart = email.split('@')[0];
    // Replace dots and underscores with spaces and capitalize first letter
    return localPart
      .replace(/[._]/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase())
      .trim() || 'Usuário';
  }

  // Validate token format (basic check)
  validateToken(token: string): boolean {
    const parts = token.split('.');
    return parts.length === 3;
  }

  // Refresh token (generate new fake token)
  async refreshToken(): Promise<string | null> {
    try {
      const user = await this.getCurrentUser();
      if (!user) {
        return null;
      }

      const newToken = this.generateFakeToken();
      await AsyncStorage.setItem(this.TOKEN_KEY, newToken);
      return newToken;
    } catch (error) {
      console.error('Error refreshing token:', error);
      return null;
    }
  }

  // Initialize auth state on app start
  async initializeAuth(): Promise<{ user: User | null; token: string | null }> {
    const user = await this.getCurrentUser();
    const token = await this.getCurrentToken();
    
    // If token exists but is invalid, clear auth
    if (token && !this.validateToken(token)) {
      await this.logout();
      return { user: null, token: null };
    }

    return { user, token };
  }
}

export default LocalAuthService;