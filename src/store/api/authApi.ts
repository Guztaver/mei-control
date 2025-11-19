import { apiSlice } from './apiSlice';
import { LoginCredentials, RegisterData, AuthResponse } from '@/types/auth';
import LocalAuthService from '@/services/localAuthService';

const localAuthService = LocalAuthService.getInstance();

export const authApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, LoginCredentials>({
      queryFn: async (credentials) => {
        try {
          const result = await localAuthService.login(credentials.email, credentials.password);
          return { data: result };
        } catch (error: any) {
          return { 
            error: { 
              status: 401, 
              data: { message: error.message || 'Login failed' } 
            } 
          };
        }
      },
    }),
    register: builder.mutation<AuthResponse, RegisterData>({
      queryFn: async (userData) => {
        try {
          const result = await localAuthService.register(userData);
          return { data: result };
        } catch (error: any) {
          return { 
            error: { 
              status: 400, 
              data: { message: error.message || 'Registration failed' } 
            } 
          };
        }
      },
    }),
    refreshToken: builder.mutation<AuthResponse, void>({
      queryFn: async () => {
        try {
          const token = await localAuthService.refreshToken();
          if (!token) {
            return { 
              error: { 
                status: 401, 
                data: { message: 'Failed to refresh token' } 
              } 
            };
          }
          return { data: { user: null as any, token, refreshToken: token } };
        } catch (error: any) {
          return { 
            error: { 
              status: 401, 
              data: { message: 'Token refresh failed' } 
            } 
          };
        }
      },
    }),
    logout: builder.mutation<void, void>({
      queryFn: async () => {
        try {
          await localAuthService.logout();
          return { data: undefined };
        } catch (error: any) {
          return { 
            error: { 
              status: 500, 
              data: { message: 'Logout failed' } 
            } 
          };
        }
      },
    }),
    forgotPassword: builder.mutation<void, { email: string }>({
      query: ({ email }) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: { email },
      }),
    }),
    resetPassword: builder.mutation<void, { token: string; password: string }>({
      query: ({ token, password }) => ({
        url: '/auth/reset-password',
        method: 'POST',
        body: { token, password },
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useRefreshTokenMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;