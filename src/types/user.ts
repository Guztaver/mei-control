export interface User {
  id: string;
  email: string;
  name: string;
  cnpj?: string;
  phone?: string;
  subscriptionStatus: 'trial' | 'premium' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface Business {
  id: string;
  userId: string;
  name: string;
  category?: string;
  revenueRange?: string;
  city?: string;
  state?: string;
  registrationDate?: Date;
  createdAt: string;
}

export interface UserPreferences {
  id: string;
  userId: string;
  currency: string;
  language: string;
  notificationsEnabled: boolean;
  darkMode: boolean;
  createdAt: string;
  updatedAt: string;
}