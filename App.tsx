import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider } from 'react-redux';
import { store } from '@/store';
import { AppNavigator } from '@/navigation';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import OfflineStatus from '@/components/common/OfflineStatus';
import { DevAutoLogin } from '@/components/common/DevAutoLogin';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Provider store={store}>
        <ErrorBoundary>
          <OfflineStatus showDetailedStatus={true} />
          <DevAutoLogin />
          <AppNavigator />
          <StatusBar style="light" />
        </ErrorBoundary>
      </Provider>
    </GestureHandlerRootView>
  );
}
