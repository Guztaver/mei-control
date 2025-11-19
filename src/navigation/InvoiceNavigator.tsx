import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { InvoiceListScreen } from '@/screens/invoices/InvoiceListScreen';
import { AddInvoiceScreen } from '@/screens/invoices/AddInvoiceScreen';
import { InvoiceDetailScreen } from '@/screens/invoices/InvoiceDetailScreen';
import { TaxCalculatorScreen } from '@/screens/invoices/TaxCalculatorScreen';
import { NFETemplatesScreen } from '@/screens/invoices/NFETemplatesScreen';

import type { InvoiceStackParamList } from './types';

const Stack = createNativeStackNavigator<InvoiceStackParamList>();

export const InvoiceNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="InvoiceList"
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
        name="InvoiceList" 
        component={InvoiceListScreen}
        options={{ title: 'Notas Fiscais' }}
      />
      <Stack.Screen 
        name="AddInvoice" 
        component={AddInvoiceScreen}
        options={{ title: 'Nova NF-e' }}
      />
      <Stack.Screen 
        name="InvoiceDetail" 
        component={InvoiceDetailScreen}
        options={{ title: 'Detalhes da NF-e' }}
      />
      <Stack.Screen 
        name="TaxCalculator" 
        component={TaxCalculatorScreen}
        options={{ title: 'Calculadora DAS' }}
      />
      <Stack.Screen 
        name="NFETemplates" 
        component={NFETemplatesScreen}
        options={{ title: 'Templates NF-e' }}
      />
    </Stack.Navigator>
  );
};