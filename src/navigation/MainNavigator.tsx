import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';
import { COLORS } from '@/utils/constants';
import { DashboardScreen } from '@/screens/dashboard/DashboardScreen';
import { TransactionNavigator } from './TransactionNavigator';
import { InvoiceNavigator } from './InvoiceNavigator';
import { PixNavigator } from './PixNavigator';
import { InsightsScreen } from '@/screens/insights/InsightsScreen';
import { AINavigator } from './AINavigator';
import { ProfileScreen } from '@/screens/profile/ProfileScreen';
import { ReportsScreen } from '@/screens/reports/ReportsScreen';

import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export const MainNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'Dashboard':
              iconName = 'dashboard';
              break;
            case 'Transactions':
              iconName = 'account-balance-wallet';
              break;
            case 'Invoices':
              iconName = 'description';
              break;
            case 'Pix':
              iconName = 'payments';
              break;
            case 'Insights':
              iconName = 'lightbulb-outline';
              break;
            case 'AI':
              iconName = 'psychology';
              break;
            case 'Profile':
              iconName = 'person';
              break;
            default:
              iconName = 'help';
          }

          return <MaterialIcons name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.background,
          borderTopColor: COLORS.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        headerStyle: {
          backgroundColor: COLORS.primary,
        },
        headerTintColor: COLORS.background,
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen}
        options={{ 
          title: 'Início',
          headerShown: true,
        }}
      />
      <Tab.Screen 
        name="Transactions" 
        component={TransactionNavigator}
        options={{ 
          title: 'Transações',
          headerShown: false,
        }}
      />
      <Tab.Screen 
        name="Invoices" 
        component={InvoiceNavigator}
        options={{ 
          title: 'NF-e',
          headerShown: false,
        }}
      />
      <Tab.Screen 
        name="Pix" 
        component={PixNavigator}
        options={{ 
          title: 'PIX',
          headerShown: false,
        }}
      />
      <Tab.Screen 
        name="Insights" 
        component={InsightsScreen}
        options={{ 
          title: 'Insights',
          headerShown: true,
        }}
      />
      <Tab.Screen 
        name="AI" 
        component={AINavigator}
        options={{ 
          title: 'Análises IA',
          headerShown: false,
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ 
          title: 'Perfil',
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  );
};