import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserPreferences } from '../slices/preferencesSlice';

export const preferencesApi = createApi({
  reducerPath: 'preferencesApi',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['Preferences'],
  endpoints: (builder) => ({
    getPreferences: builder.query<UserPreferences, void>({
      queryFn: async () => {
        try {
          // In a real app, this would fetch from your backend
          // For now, we'll simulate with AsyncStorage
          const stored = await AsyncStorage.getItem('userPreferences');
          if (stored) {
            return { data: JSON.parse(stored) };
          }
          return { data: {} as UserPreferences };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      providesTags: ['Preferences'],
    }),
    updatePreferences: builder.mutation<UserPreferences, Partial<UserPreferences>>({
      queryFn: async (preferences) => {
        try {
          // In a real app, this would update your backend
          // For now, we'll simulate with AsyncStorage
          const existing = await AsyncStorage.getItem('userPreferences');
          const current = existing ? JSON.parse(existing) : {};
          const updated = { ...current, ...preferences };
          await AsyncStorage.setItem('userPreferences', JSON.stringify(updated));
          return { data: updated };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['Preferences'],
    }),
    resetPreferences: builder.mutation<void, void>({
      queryFn: async () => {
        try {
          await AsyncStorage.removeItem('userPreferences');
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['Preferences'],
    }),
  }),
});

export const {
  useGetPreferencesQuery,
  useUpdatePreferencesMutation,
  useResetPreferencesMutation,
} = preferencesApi;