import { useDispatch, useSelector } from 'react-redux';
import { useCallback } from 'react';
import { RootState } from '@/store';
import { 
  loginStart, 
  loginSuccess, 
  loginFailure, 
  logout, 
  updateUser,
  clearError,
  setFirstLaunch
} from '@/store/slices/authSlice';
import { useLoginMutation, useLogoutMutation } from '@/store/api/authApi';
import { LoginCredentials, RegisterData } from '@/types/auth';

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, isLoading, error } = useSelector(
    (state: RootState) => state.auth
  );
  
  const [loginMutation] = useLoginMutation();
  const [logoutMutation] = useLogoutMutation();

  const login = useCallback(async (credentials: LoginCredentials) => {
    try {
      dispatch(loginStart());
      const result = await loginMutation(credentials).unwrap();
      dispatch(loginSuccess({ user: result.user, token: result.token }));
      return result;
    } catch (error: any) {
      const errorMessage = error.data?.message || 'Erro ao fazer login';
      dispatch(loginFailure(errorMessage));
      throw error;
    }
  }, [dispatch, loginMutation]);

  const register = useCallback(async (userData: RegisterData) => {
    try {
      dispatch(loginStart());
      // Registration logic would be implemented here
      // For now, we'll simulate a successful registration
      const mockUser = {
        id: '1',
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
        cnpj: userData.cnpj,
        subscriptionStatus: 'trial' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const mockToken = 'mock-jwt-token';
      dispatch(loginSuccess({ user: mockUser, token: mockToken }));
      return { user: mockUser, token: mockToken };
    } catch (error: any) {
      const errorMessage = error.data?.message || 'Erro ao criar conta';
      dispatch(loginFailure(errorMessage));
      throw error;
    }
  }, [dispatch]);

  const signOut = useCallback(async () => {
    try {
      await logoutMutation().unwrap();
    } catch (error) {
      // Continue with logout even if API call fails
      console.error('Logout API error:', error);
    } finally {
      dispatch(logout());
    }
  }, [dispatch, logoutMutation]);

  const updateUserProfile = useCallback((userData: Partial<typeof user>) => {
    if (user) {
      dispatch(updateUser(userData));
    }
  }, [dispatch, user]);

  const clearAuthError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  const setFirstLaunchFlag = useCallback((isFirstLaunch: boolean) => {
    dispatch(setFirstLaunch(isFirstLaunch));
  }, [dispatch]);

  return {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout: signOut,
    updateUser: updateUserProfile,
    clearError: clearAuthError,
    setFirstLaunch: setFirstLaunchFlag,
  };
};