import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TransactionListScreen } from '@/screens/transactions/TransactionListScreen';
import { AddTransactionScreen } from '@/screens/transactions/AddTransactionScreen';
import { TransactionDetailScreen } from '@/screens/transactions/TransactionDetailScreen';

import type { TransactionStackParamList } from './types';

const Stack = createNativeStackNavigator<TransactionStackParamList>();

export const TransactionNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="TransactionList"
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: '#2E7D32',
        },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="TransactionList" 
        component={TransactionListScreen}
        options={{ title: 'Transações' }}
      />
      <Stack.Screen 
        name="AddTransaction" 
        component={AddTransactionScreen}
        options={{ title: 'Nova Transação' }}
      />
      <Stack.Screen 
        name="TransactionDetail" 
        component={TransactionDetailScreen}
        options={{ title: 'Detalhes' }}
      />
    </Stack.Navigator>
  );
};