import { useDispatch, useSelector } from 'react-redux';
import { useCallback, useEffect } from 'react';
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
import LocalAuthService from '@/services/localAuthService';
import LocalDataService from '@/services/localDataService';
import { LoginCredentials, RegisterData } from '@/types/auth';

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, isLoading, error } = useSelector(
    (state: RootState) => state.auth
  );
  
  const authService = LocalAuthService.getInstance();
  const dataService = LocalDataService.getInstance();

  // Initialize auth state and sample data on mount
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Initialize sample data
        await dataService.initializeSampleData();
        
        // Initialize auth state
        const { user: storedUser, token: storedToken } = await authService.initializeAuth();
        if (storedUser && storedToken) {
          dispatch(loginSuccess({ user: storedUser, token: storedToken }));
        }
      } catch (error) {
        console.error('Error initializing app:', error);
      }
    };

    initializeApp();
  }, [dispatch, authService, dataService]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    try {
      dispatch(loginStart());
      const result = await authService.login(credentials.email, credentials.password);
      dispatch(loginSuccess({ user: result.user, token: result.token }));
      return result;
    } catch (error: any) {
      const errorMessage = error.message || 'Erro ao fazer login';
      dispatch(loginFailure(errorMessage));
      throw error;
    }
  }, [dispatch, authService]);

  const register = useCallback(async (userData: RegisterData) => {
    try {
      dispatch(loginStart());
      const result = await authService.register(userData);
      dispatch(loginSuccess({ user: result.user, token: result.token }));
      return result;
    } catch (error: any) {
      const errorMessage = error.message || 'Erro ao criar conta';
      dispatch(loginFailure(errorMessage));
      throw error;
    }
  }, [dispatch, authService]);

  const signOut = useCallback(async () => {
    try {
      await authService.logout();
    } catch (error) {
      // Continue with logout even if local storage fails
      console.error('Logout error:', error);
    } finally {
      dispatch(logout());
    }
  }, [dispatch, authService]);

  const updateUserProfile = useCallback((userData: Partial<typeof user>) => {
    if (user) {
      dispatch(updateUser(userData as any));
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