import 'react-native-gesture-handler/jestSetup';

// Global type declarations
declare global {
  namespace NodeJS {
    interface Global {
      performance: {
        now: () => number;
        mark: jest.Mock;
        measure: jest.Mock;
        getEntriesByName: jest.Mock;
        getEntriesByType: jest.Mock;
        clearMarks: jest.Mock;
        clearMeasures: jest.Mock;
      };
      fetch: jest.Mock;
      console: {
        warn: jest.Mock;
        error: jest.Mock;
      };
      flushPromises: () => Promise<void>;
    }
  }

  var global: any & NodeJS.Global;
}

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  Reanimated.default.call = () => {};
  return Reanimated;
});

// Silence the warning: Animated: `useNativeDriver` is not supported
jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper');

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock @expo/vector-icons
jest.mock('@expo/vector-icons', () => ({
  MaterialIcons: 'Icon',
}));

// Mock react-navigation
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
    dispatch: jest.fn(),
    setOptions: jest.fn(),
    isFocused: jest.fn(() => true),
    addListener: jest.fn(() => jest.fn()),
  }),
  useRoute: () => ({
    params: {},
    name: 'MockScreen',
    key: 'MockScreen-key',
  }),
  useFocusEffect: jest.fn(),
  useIsFocused: jest.fn(() => true),
}));

// Mock expo-camera
jest.mock('expo-camera', () => ({
  Camera: {
    Constants: {
      Type: { front: 'front', back: 'back' },
      FlashMode: { on: 'on', off: 'off', auto: 'auto' },
      WhiteBalance: { auto: 'auto' },
      FocusMode: { auto: 'auto' },
    },
  },
  requestCameraPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
}));

// Mock expo-image-picker
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
  launchImageLibraryAsync: jest.fn(() =>
    Promise.resolve({
      cancelled: false,
      assets: [{ uri: 'mock-image-uri' }],
    })
  ),
}));

// Mock expo-file-system
jest.mock('expo-file-system', () => ({
  documentDirectory: 'mock-document-directory',
  makeDirectoryAsync: jest.fn(() => Promise.resolve()),
  writeAsStringAsync: jest.fn(() => Promise.resolve()),
  readAsStringAsync: jest.fn(() => Promise.resolve('mock-content')),
  deleteAsync: jest.fn(() => Promise.resolve()),
  getInfoAsync: jest.fn(() =>
    Promise.resolve({
      exists: true,
      size: 1024,
      uri: 'mock-file-uri',
    })
  ),
}));

// Mock Redux store
jest.mock('@/store', () => ({
  store: {
    getState: () => ({}),
    dispatch: jest.fn(),
    subscribe: jest.fn(),
  },
}));

// Mock performance API
global.performance = {
  now: jest.fn(() => Date.now()),
  mark: jest.fn(),
  measure: jest.fn(),
  getEntriesByName: jest.fn(() => []),
  getEntriesByType: jest.fn(() => []),
  clearMarks: jest.fn(),
  clearMeasures: jest.fn(),
};

// Mock fetch
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({}),
    text: () => Promise.resolve(''),
  })
);

// Add custom matchers
import '@testing-library/jest-native/extend-expect';

// Mock console methods in tests
global.console = {
  ...console,
  warn: jest.fn(),
  error: jest.fn(),
};

// Setup global test utilities
global.flushPromises = () => new Promise(setImmediate);

// Mock dimensions
jest.mock('react-native/Libraries/Utilities/Dimensions', () => ({
  get: jest.fn(() => ({
    width: 375,
    height: 812,
    scale: 2,
    fontScale: 1,
  })),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
}));

// Mock Platform
jest.mock('react-native/Libraries/Utilities/Platform', () => ({
  OS: 'ios',
  select: jest.fn((obj) => obj.ios || obj.default),
  Version: '14.0',
}));

// Mock Alert
jest.mock('react-native/Libraries/Alert/Alert', () => ({
  alert: jest.fn(),
}));

// Mock Linking
jest.mock('react-native/Libraries/Linking/Linking', () => ({
  openURL: jest.fn(() => Promise.resolve('mock-open-url')),
  canOpenURL: jest.fn(() => Promise.resolve(true)),
  getInitialURL: jest.fn(() => Promise.resolve(null)),
}));

// Mock expo-network
jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn(() =>
    Promise.resolve({
      isConnected: true,
      isInternetReachable: true,
      type: 'wifi',
    })
  ),
  getIpAddressAsync: jest.fn(() => Promise.resolve('192.168.1.100')),
}));

// Mock constants
jest.mock('@/utils/constants', () => ({
  COLORS: {
    primary: '#2E7D32',
    secondary: '#1976D2',
    success: '#4CAF50',
    warning: '#FF9800',
    error: '#F44336',
    background: '#FFFFFF',
    surface: '#F5F5F5',
    text: '#212121',
    textSecondary: '#757575',
    border: '#E0E0E0',
  },
  SPACING: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  SIZES: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
  },
  TRANSACTION_CATEGORIES: {
    income: ['Vendas', 'Serviços', 'Outras Receitas'],
    expense: ['Aluguel', 'Contas', 'Marketing', 'Outras Despesas'],
  },
  PAYMENT_METHODS: ['Dinheiro', 'Cartão', 'Transferência', 'PIX'],
}));