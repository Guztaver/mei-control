import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { COLORS } from '@/utils/constants';
import { AIAnalyticsScreen } from '@/screens/ai/AIAnalyticsScreen';

import type { AIStackParamList } from './types';

const Stack = createNativeStackNavigator<AIStackParamList>();

export const AINavigator: React.FC = () => {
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
        name="AIAnalytics" 
        component={AIAnalyticsScreen}
        options={{ 
          title: 'Análises IA',
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
};