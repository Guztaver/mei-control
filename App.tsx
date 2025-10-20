import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { store } from '@/store';
import { AppNavigator } from '@/navigation';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import OfflineStatus from '@/components/common/OfflineStatus';

export default function App() {
  return (
    <Provider store={store}>
      <ErrorBoundary>
        <OfflineStatus showDetailedStatus={true} />
        <AppNavigator />
        <StatusBar style="light" />
      </ErrorBoundary>
    </Provider>
  );
}
