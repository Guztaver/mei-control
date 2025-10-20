import { device, element, by, expect } from 'detox';

describe('Transactions Flow', () => {
  beforeAll(async () => {
    await device.launchApp();
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should display transactions list', async () => {
    await expect(element(by.id('transactions-screen'))).toBeVisible();
    await expect(element(by.text('Transações'))).toBeVisible();
  });

  it('should navigate to add transaction screen', async () => {
    await element(by.id('add-income-button')).tap();
    await expect(element(by.id('add-transaction-screen'))).toBeVisible();
    await expect(element(by.text('Adicionar Receita'))).toBeVisible();
  });

  it('should create a new transaction', async () => {
    // Navigate to add transaction
    await element(by.id('add-income-button')).tap();
    
    // Fill form
    await element(by.id('description-input')).typeText('Venda de produto');
    await element(by.id('amount-input')).typeText('100');
    await element(by.id('category-input')).tap();
    await element(by.text('Vendas')).tap();
    
    // Submit
    await element(by.id('submit-button')).tap();
    
    // Verify transaction was created
    await expect(element(by.text('Venda de produto'))).toBeVisible();
    await expect(element(by.text('R$ 100,00'))).toBeVisible();
  });

  it('should search transactions', async () => {
    // Type in search
    await element(by.id('search-input')).typeText('Venda');
    
    // Verify filtered results
    await expect(element(by.text('Venda de produto'))).toBeVisible();
  });

  it('should filter transactions by type', async () => {
    // Open filter modal
    await element(by.id('filter-button')).tap();
    await expect(element(by.text('Filtrar Transações'))).toBeVisible();
    
    // Select income filter
    await element(by.text('Receitas')).tap();
    await element(by.text('Aplicar Filtros')).tap();
    
    // Verify filter is applied
    await expect(element(by.id('filter-applied-indicator'))).toBeVisible();
  });

  it('should view transaction details', async () => {
    // Tap on transaction
    await element(by.text('Venda de produto')).tap();
    
    // Verify details screen
    await expect(element(by.id('transaction-detail-screen'))).toBeVisible();
    await expect(element(by.text('Detalhes da Transação'))).toBeVisible();
    await expect(element(by.text('Venda de produto'))).toBeVisible();
    await expect(element(by.text('R$ 100,00'))).toBeVisible();
  });

  it('should delete a transaction', async () => {
    // Long press on transaction
    await element(by.text('Venda de produto')).longPress();
    
    // Confirm deletion
    await expect(element(by.text('Confirmar Exclusão'))).toBeVisible();
    await element(by.text('Excluir')).tap();
    
    // Verify transaction is deleted
    await expect(element(by.text('Venda de produto'))).not.toBeVisible();
  });

  it('should display summary cards', async () => {
    await expect(element(by.id('summary-cards'))).toBeVisible();
    await expect(element(by.id('income-summary'))).toBeVisible();
    await expect(element(by.id('expense-summary'))).toBeVisible();
    await expect(element(by.id('balance-summary'))).toBeVisible();
  });

  it('should refresh transactions', async () => {
    // Pull to refresh
    await element(by.id('transaction-list')).swipe('down', 'fast', 0.5);
    
    // Verify loading indicator
    await expect(element(by.id('refresh-indicator'))).toBeVisible();
  });
});

describe('Transaction Validation', () => {
  beforeEach(async () => {
    await device.reloadReactNative();
    await element(by.id('add-income-button')).tap();
  });

  it('should validate required fields', async () => {
    // Try to submit without filling required fields
    await element(by.id('submit-button')).tap();
    
    // Should show validation errors
    await expect(element(by.text('Descrição é obrigatória'))).toBeVisible();
    await expect(element(by.text('Valor é obrigatório'))).toBeVisible();
  });

  it('should validate amount format', async () => {
    await element(by.id('description-input')).typeText('Test');
    await element(by.id('amount-input')).typeText('invalid');
    await element(by.id('submit-button')).tap();
    
    await expect(element(by.text('Valor inválido'))).toBeVisible();
  });

  it('should require category selection', async () => {
    await element(by.id('description-input')).typeText('Test');
    await element(by.id('amount-input')).typeText('100');
    await element(by.id('submit-button')).tap();
    
    await expect(element(by.text('Categoria é obrigatória'))).toBeVisible();
  });
});

describe('Performance Tests', () => {
  it('should load transactions within acceptable time', async () => {
    const startTime = Date.now();
    await device.launchApp();
    await expect(element(by.id('transactions-screen'))).toBeVisible();
    const loadTime = Date.now() - startTime;
    
    // Should load within 3 seconds
    expect(loadTime).toBeLessThan(3000);
  });

  it('should handle large number of transactions', async () => {
    // This test would require mocking large datasets
    // For now, just verify smooth scrolling
    await element(by.id('transaction-list')).scrollTo('bottom');
    await expect(element(by.id('transaction-list'))).toBeVisible();
  });
});