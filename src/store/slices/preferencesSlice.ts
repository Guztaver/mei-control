import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: 'pt-BR' | 'en-US';
  currency: 'BRL' | 'USD' | 'EUR';
  notifications: {
    enabled: boolean;
    taxReminders: boolean;
    lowBalanceAlerts: boolean;
    monthlyReports: boolean;
  };
  dashboard: {
    defaultPeriod: 'month' | 'quarter' | 'year';
    showCharts: boolean;
    showQuickActions: boolean;
  };
  transactions: {
    defaultView: 'list' | 'grid';
    autoCategorize: boolean;
    showCategories: boolean;
  };
  privacy: {
    biometricAuth: boolean;
    dataAnalytics: boolean;
    crashReporting: boolean;
  };
  business: {
    category: string;
    taxRegime: 'MEI' | 'Simples Nacional' | 'Lucro Presumido';
    state: string;
  };
}

const initialState: UserPreferences = {
  theme: 'system',
  language: 'pt-BR',
  currency: 'BRL',
  notifications: {
    enabled: true,
    taxReminders: true,
    lowBalanceAlerts: true,
    monthlyReports: true,
  },
  dashboard: {
    defaultPeriod: 'month',
    showCharts: true,
    showQuickActions: true,
  },
  transactions: {
    defaultView: 'list',
    autoCategorize: false,
    showCategories: true,
  },
  privacy: {
    biometricAuth: false,
    dataAnalytics: true,
    crashReporting: true,
  },
  business: {
    category: '',
    taxRegime: 'MEI',
    state: '',
  },
};

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    updateTheme: (state, action: PayloadAction<UserPreferences['theme']>) => {
      state.theme = action.payload;
    },
    updateLanguage: (state, action: PayloadAction<UserPreferences['language']>) => {
      state.language = action.payload;
    },
    updateCurrency: (state, action: PayloadAction<UserPreferences['currency']>) => {
      state.currency = action.payload;
    },
    updateNotifications: (state, action: PayloadAction<Partial<UserPreferences['notifications']>>) => {
      state.notifications = { ...state.notifications, ...action.payload };
    },
    updateDashboardPreferences: (state, action: PayloadAction<Partial<UserPreferences['dashboard']>>) => {
      state.dashboard = { ...state.dashboard, ...action.payload };
    },
    updateTransactionPreferences: (state, action: PayloadAction<Partial<UserPreferences['transactions']>>) => {
      state.transactions = { ...state.transactions, ...action.payload };
    },
    updatePrivacyPreferences: (state, action: PayloadAction<Partial<UserPreferences['privacy']>>) => {
      state.privacy = { ...state.privacy, ...action.payload };
    },
    updateBusinessPreferences: (state, action: PayloadAction<Partial<UserPreferences['business']>>) => {
      state.business = { ...state.business, ...action.payload };
    },
    resetPreferences: () => initialState,
    loadPreferences: (state, action: PayloadAction<Partial<UserPreferences>>) => {
      return { ...state, ...action.payload };
    },
  },
});

export const {
  updateTheme,
  updateLanguage,
  updateCurrency,
  updateNotifications,
  updateDashboardPreferences,
  updateTransactionPreferences,
  updatePrivacyPreferences,
  updateBusinessPreferences,
  resetPreferences,
  loadPreferences,
} = preferencesSlice.actions;

export default preferencesSlice.reducer;