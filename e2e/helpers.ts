import { device, element, by, expect } from 'detox';

// Navigation helpers
export const navigateTo = async (screenId: string) => {
  await element(by.id(screenId)).tap();
};

export const expectScreenVisible = async (screenId: string) => {
  await expect(element(by.id(screenId))).toBeVisible();
};

// Form helpers
export const fillInput = async (testId: string, text: string) => {
  await element(by.id(testId)).typeText(text);
};

export const tapButton = async (testId: string) => {
  await element(by.id(testId)).tap();
};

export const submitForm = async () => {
  await element(by.id('submit-button')).tap();
};

// List helpers
export const scrollToItem = async (listId: string, direction: 'up' | 'down' = 'down') => {
  await element(by.id(listId)).scroll(direction, 'fast', 0.5);
};

export const waitForElementToAppear = async (testId: string, timeout = 5000) => {
  await waitFor(element(by.id(testId)))
    .toBeVisible()
    .withTimeout(timeout);
};

export const waitForElementToDisappear = async (testId: string, timeout = 5000) => {
  await waitFor(element(by.id(testId)))
    .not.toBeVisible()
    .withTimeout(timeout);
};

// Assertion helpers
export const expectTextVisible = async (text: string) => {
  await expect(element(by.text(text))).toBeVisible();
};

export const expectTextNotVisible = async (text: string) => {
  await expect(element(by.text(text))).not.toBeVisible();
};

export const expectElementVisible = async (testId: string) => {
  await expect(element(by.id(testId))).toBeVisible();
};

export const expectElementNotVisible = async (testId: string) => {
  await expect(element(by.id(testId))).not.toBeVisible();
};

// Modal helpers
export const expectModalVisible = async (modalText: string) => {
  await expect(element(by.text(modalText))).toBeVisible();
};

export const closeModal = async (buttonText = 'Fechar') => {
  await element(by.text(buttonText)).tap();
};

// Alert helpers
export const confirmAlert = async () => {
  await element(by.text('Confirmar')).tap();
};

export const cancelAlert = async () => {
  await element(by.text('Cancelar')).tap();
};

// Performance helpers
export const measureLoadTime = async (action: () => Promise<void>) => {
  const startTime = Date.now();
  await action();
  return Date.now() - startTime;
};

// Authentication helpers
export const login = async (email = 'test@example.com', password = 'password123') => {
  await fillInput('email-input', email);
  await fillInput('password-input', password);
  await tapButton('login-button');
};

export const logout = async () => {
  await element(by.id('profile-tab')).tap();
  await element(by.id('logout-button')).tap();
  await confirmAlert();
};

// Transaction helpers
export const createTransaction = async (
  description: string,
  amount: string,
  category: string,
  type: 'income' | 'expense' = 'income'
) => {
  await element(by.id(`add-${type}-button`)).tap();
  await fillInput('description-input', description);
  await fillInput('amount-input', amount);
  await element(by.id('category-input')).tap();
  await element(by.text(category)).tap();
  await submitForm();
};

export const searchTransactions = async (searchTerm: string) => {
  await fillInput('search-input', searchTerm);
};

// PIX helpers
export const sendPix = async (amount: string, recipient: string) => {
  await navigateTo('pix-screen');
  await element(by.id('send-pix-button')).tap();
  await fillInput('amount-input', amount);
  await fillInput('recipient-input', recipient);
  await submitForm();
};

// Export helpers
export const exportData = async (exportType: string, format: string) => {
  await navigateTo('export-screen');
  await element(by.text(exportType)).tap();
  await element(by.text(format)).tap();
  await tapButton('export-button');
};

// Common test flows
export const completeOnboarding = async () => {
  await element(by.id('get-started-button')).tap();
  await element(by.id('next-button')).tap();
  await element(by.id('next-button')).tap();
  await element(by.id('finish-button')).tap();
};

export const skipOnboarding = async () => {
  await element(by.id('skip-button')).tap();
};

// Device helpers
export const setNetworkCondition = async (condition: 'online' | 'offline' | 'slow') => {
  // This would require network simulation capabilities
  // Implementation depends on the testing setup
  console.log(`Setting network condition to: ${condition}`);
};

export const takeScreenshot = async (name: string) => {
  await device.takeScreenshot(name);
};

// Cleanup helpers
export const clearAllData = async () => {
  // Navigate to settings and clear data
  await navigateTo('settings-screen');
  await element(by.id('clear-data-button')).tap();
  await confirmAlert();
};

// Retry helpers
export const retryAction = async (action: () => Promise<void>, maxRetries = 3) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await action();
      return;
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
};