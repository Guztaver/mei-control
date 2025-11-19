import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useLoginMutation } from '@/store/api/authApi';
import { loginSuccess } from '@/store/slices/authSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEV_CREDENTIALS = {
  email: 'dev@test.com',
  password: 'Password123',
};

export const DevAutoLogin: React.FC = () => {
  const dispatch = useDispatch();
  const [login, { isLoading }] = useLoginMutation();

  useEffect(() => {
    const autoLogin = async () => {
      try {
        // Check if already logged in
        const storedToken = await AsyncStorage.getItem('authToken');
        const storedUser = await AsyncStorage.getItem('authUser');
        
        if (storedToken && storedUser) {
          dispatch(loginSuccess({
            user: JSON.parse(storedUser),
            token: storedToken,
          }));
          return;
        }

        // Auto-login with dev credentials
        const result = await login(DEV_CREDENTIALS).unwrap();
        
        if (result) {
          // Store auth data
          await AsyncStorage.setItem('authToken', result.token);
          await AsyncStorage.setItem('authUser', JSON.stringify(result.user));
          
          dispatch(loginSuccess({
            user: result.user,
            token: result.token,
          }));
        }
      } catch (error) {
        console.log('Auto-login failed:', error);
      }
    };

    if (__DEV__) {
      autoLogin();
    }
  }, [dispatch, login]);

  return null; // This component doesn't render anything
};