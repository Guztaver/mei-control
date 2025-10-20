import React from 'react';
import { fireEvent, render, waitFor } from '@/test/utils';
import { TransactionListScreen } from '../TransactionListScreen';
import { createMockTransaction } from '@/test/utils';

// Mock the API hooks
jest.mock('@/store/api/transactionApi', () => ({
  useGetTransactionsQuery: jest.fn(),
  useDeleteTransactionMutation: jest.fn(),
}));

// Mock navigation
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  setOptions: jest.fn(),
};

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => mockNavigation,
  useRoute: () => ({
    params: {},
  }),
}));

describe('TransactionListScreen', () => {
  const mockTransactions = [
    createMockTransaction({ id: '1', description: 'Transaction 1', amount: 100 }),
    createMockTransaction({ id: '2', description: 'Transaction 2', amount: 200 }),
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state initially', () => {
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    const { getByTestId } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    expectComponentToExist(getByTestId, 'loading-spinner');
  });

  it('renders transactions list when data is loaded', async () => {
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: mockTransactions,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      expectTextToExist(getByText, 'Transaction 1');
      expectTextToExist(getByText, 'Transaction 2');
    });
  });

  it('renders empty state when no transactions', () => {
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    expectTextToExist(getByText, 'Nenhuma transação');
  });

  it('renders error state when API fails', () => {
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: { message: 'API Error' },
      refetch: jest.fn(),
    });

    const { getByText } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    expectTextToExist(getByText, 'Sem Conexão');
  });

  it('navigates to add transaction screen when + Receita is pressed', async () => {
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: mockTransactions,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      const addButton = getByText('+ Receita');
      fireEvent.press(addButton);
    });

    expect(mockNavigation.navigate).toHaveBeenCalledWith('AddTransaction', { type: 'income' });
  });

  it('navigates to add transaction screen when + Despesa is pressed', async () => {
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: mockTransactions,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      const addButton = getByText('+ Despesa');
      fireEvent.press(addButton);
    });

    expect(mockNavigation.navigate).toHaveBeenCalledWith('AddTransaction', { type: 'expense' });
  });

  it('navigates to transaction detail when transaction is pressed', async () => {
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: mockTransactions,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      const transaction = getByText('Transaction 1');
      fireEvent.press(transaction);
    });

    expect(mockNavigation.navigate).toHaveBeenCalledWith('TransactionDetail', { 
      transactionId: '1' 
    });
  });

  it('shows delete confirmation when transaction is long pressed', async () => {
    const { useGetTransactionsQuery, useDeleteTransactionMutation } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: mockTransactions,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });
    
    const mockDeleteTransaction = jest.fn();
    useDeleteTransactionMutation.mockReturnValue([mockDeleteTransaction, { isLoading: false }]);

    const { getByText, getByRole } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      const transaction = getByText('Transaction 1');
      fireEvent(transaction, 'longPress');
    });

    // Check if alert is shown
    expect(getByRole('alert')).toBeTruthy();
  });

  it('filters transactions by search query', async () => {
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: mockTransactions,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByPlaceholderText, queryByText } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      const searchInput = getByPlaceholderText('Buscar transações...');
      fireEvent.changeText(searchInput, 'Transaction 1');
    });

    // Should show only Transaction 1
    expect(queryByText('Transaction 1')).toBeTruthy();
    expect(queryByText('Transaction 2')).toBeFalsy();
  });

  it('shows summary cards with correct totals', async () => {
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: mockTransactions,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      expectTextToExist(getByText, 'R$ 300,00'); // Total income
    });
  });

  it('refreshes data when pull to refresh is triggered', async () => {
    const mockRefetch = jest.fn();
    const { useGetTransactionsQuery } = require('@/store/api/transactionApi');
    useGetTransactionsQuery.mockReturnValue({
      data: mockTransactions,
      isLoading: false,
      error: null,
      refetch: mockRefetch,
    });

    const { getByTestId } = render(
      <TransactionListScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      const flatList = getByTestId('transaction-list');
      fireEvent(flatList, 'refresh');
    });

    expect(mockRefetch).toHaveBeenCalled();
  });
});