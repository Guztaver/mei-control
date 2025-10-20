import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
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
          // For now, we'll simulate with localStorage
          const stored = localStorage.getItem('userPreferences');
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
          // For now, we'll simulate with localStorage
          const existing = localStorage.getItem('userPreferences');
          const current = existing ? JSON.parse(existing) : {};
          const updated = { ...current, ...preferences };
          localStorage.setItem('userPreferences', JSON.stringify(updated));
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
          localStorage.removeItem('userPreferences');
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