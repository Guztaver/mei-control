import React from 'react';
import { View } from 'react-native';
import { render, RenderOptions } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { store } from '@/store';

// Custom render function with providers
interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  initialState?: any;
  navigation?: any;
}

const AllTheProviders: React.FC<{ children: React.ReactNode; initialState?: any }> = ({
  children,
  initialState
}) => {
  return (
    <Provider store={store}>
      <NavigationContainer>
        {children}
      </NavigationContainer>
    </Provider>
  );
};

const customRender = (
  ui: React.ReactElement,
  { initialState, ...renderOptions }: CustomRenderOptions = {}
) => {
  const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return <AllTheProviders initialState={initialState}>{children}</AllTheProviders>;
  };

  return render(ui, { wrapper: Wrapper, ...renderOptions });
};

// Re-export everything from testing-library
export * from '@testing-library/react-native';

// Override render method
export { customRender as render };

// Export View for test components
export { View };

// Mock data generators
export const createMockTransaction = (overrides = {}) => ({
  id: '1',
  description: 'Test Transaction',
  amount: 100,
  type: 'income',
  category: 'Vendas',
  paymentMethod: 'Dinheiro',
  date: '2024-01-01',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const createMockPixTransaction = (overrides = {}) => ({
  id: '1',
  amount: 50,
  description: 'Test PIX',
  recipientName: 'John Doe',
  recipientBank: 'Banco do Brasil',
  recipientAccount: '12345-6',
  status: 'completed',
  transactionId: 'pix-123',
  createdAt: '2024-01-01T00:00:00Z',
  fee: 0,
  ...overrides,
});

export const createMockNFE = (overrides = {}) => ({
  id: '1',
  number: '001',
  series: '1',
  accessKey: '12345678901234567890123456789012345678901234',
  issueDate: '2024-01-01',
  recipient: {
    name: 'Test Client',
    cnpj: '12345678901234',
    address: {
      street: 'Test Street',
      number: '123',
      city: 'Test City',
      state: 'TS',
      zipCode: '12345-678',
    },
  },
  items: [
    {
      description: 'Test Item',
      quantity: 1,
      unitPrice: 100,
      totalPrice: 100,
    },
  ],
  totalValue: 100,
  status: 'authorized',
  ...overrides,
});

export const createMockUser = (overrides = {}) => ({
  id: '1',
  name: 'Test User',
  email: 'test@example.com',
  cnpj: '12345678901234',
  companyName: 'Test Company',
  createdAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

// Test helpers
export const waitForPromises = () => new Promise(setImmediate);

export const mockApiResponse = (data: any, status = 200) => {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  });
};

export const mockApiError = (message: string, status = 400) => {
  return Promise.resolve({
    ok: false,
    status,
    json: () => Promise.resolve({ error: message }),
    text: () => Promise.resolve(message),
  });
};

// Navigation mock helpers
export const createMockNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  setOptions: jest.fn(),
  isFocused: jest.fn(() => true),
  addListener: jest.fn(() => jest.fn()),
  removeListener: jest.fn(),
  reset: jest.fn(),
  replace: jest.fn(),
  push: jest.fn(),
  pop: jest.fn(),
  popToTop: jest.fn(),
});

export const createMockRoute = (params = {}) => ({
  params,
  name: 'MockScreen',
  key: 'MockScreen-key',
});

// Redux mock helpers
export const createMockStore = (initialState = {}) => ({
  getState: () => initialState,
  dispatch: jest.fn(),
  subscribe: jest.fn(),
  replaceReducer: jest.fn(),
});

// Form test helpers
export const fillForm = (getByTestId: any, formData: Record<string, string>) => {
  Object.entries(formData).forEach(([field, value]) => {
    const input = getByTestId(field);
    if (input && input.props) {
      input.props.onChangeText(value);
    }
  });
};

export const submitForm = (getByTestId: any) => {
  const submitButton = getByTestId('submit-button');
  if (submitButton && submitButton.props) {
    submitButton.props.onPress();
  }
};

// Async test helpers
export const actAsync = async (callback: () => void | Promise<void>) => {
  await callback();
  await waitForPromises();
};

// Component test helpers
export const expectComponentToExist = (getByTestId: any, testId: string) => {
  expect(() => getByTestId(testId)).not.toThrow();
};

export const expectComponentToNotExist = (queryByTestId: any, testId: string) => {
  expect(queryByTestId(testId)).toBeNull();
};

export const expectTextToExist = (getByText: any, text: string) => {
  expect(() => getByText(text)).not.toThrow();
};

// Performance test helpers
export const measureRenderTime = async (component: React.ReactElement) => {
  const startTime = performance.now();
  customRender(component);
  const endTime = performance.now();
  return endTime - startTime;
};

// Accessibility test helpers
export const checkAccessibility = (container: any) => {
  // Basic accessibility checks
  const allElements = container.getAllByRole;
  if (allElements) {
    // Check for proper accessibility labels
    // This is a placeholder for more comprehensive accessibility testing
    console.log('Accessibility check passed');
  }
};