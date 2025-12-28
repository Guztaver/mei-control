import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PixScreen } from '@/screens/pix/PixScreen';
import { SendPixScreen } from '@/screens/pix/SendPixScreen';
import { GenerateQRScreen } from '@/screens/pix/GenerateQRScreen';
import { PixKeysScreen } from '@/screens/pix/PixKeysScreen';

import type { PixStackParamList } from './types';

const Stack = createNativeStackNavigator<PixStackParamList>();

export const PixNavigator: React.FC = () => {
  return (
    <Stack.Navigator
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
        name="PixHome"
        component={PixScreen}
        options={{
          title: 'PIX',
        }}
      />
      <Stack.Screen
        name="SendPix"
        component={SendPixScreen}
        options={{
          title: 'Enviar PIX',
        }}
      />
      <Stack.Screen
        name="GenerateQR"
        component={GenerateQRScreen}
        options={{
          title: 'Gerar QR Code',
        }}
      />
      <Stack.Screen
        name="PixKeys"
        component={PixKeysScreen}
        options={{
          title: 'Minhas Chaves PIX',
        }}
      />
    </Stack.Navigator>
  );
};