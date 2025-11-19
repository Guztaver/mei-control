import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { COLORS } from '@/utils/constants';
import { BankIntegrationScreen } from '@/screens/bank/BankIntegrationScreen';

import type { BankStackParamList } from './types';

const Stack = createNativeStackNavigator<BankStackParamList>();

export const BankNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: COLORS.primary,
        },
        headerTintColor: COLORS.background,
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="BankIntegration" 
        component={BankIntegrationScreen}
        options={{ 
          title: 'Contas Bancárias',
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
};