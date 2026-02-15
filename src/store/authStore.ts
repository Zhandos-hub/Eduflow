import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';

interface AuthState {
  token: string | null;
  username: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (token: string, username: string) => Promise<void>;
  signOut: () => Promise<void>;
  loadToken: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  username: null,
  isAuthenticated: false,
  isLoading: true,

  signIn: async (token: string, username: string) => {
    await AsyncStorage.setItem('userToken', token);
    await AsyncStorage.setItem('userName', username);
    set({ token, username, isAuthenticated: true });
  },

  signOut: async () => {
    await AsyncStorage.removeItem('userToken');
    await AsyncStorage.removeItem('userName');
    set({ token: null, username: null, isAuthenticated: false });
  },

  loadToken: async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const username = await AsyncStorage.getItem('userName');

      if (!token || !username) {
        set({ token: null, username: null, isAuthenticated: false, isLoading: false });
        return;
      }

      // Set token first so API requests can immediately use it.
      set({ token, username });

      // Validate token by requesting profile data.
      const profileResponse = await api.getProfile();
      const hasValidUser = !!(profileResponse?.id || profileResponse?.user?.id);

      if (hasValidUser) {
        set({ isAuthenticated: true, isLoading: false });
        return;
      }

      console.log('Stored token is invalid. Clearing local auth data.');
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('userName');
      set({ token: null, username: null, isAuthenticated: false, isLoading: false });
    } catch {
      set({ token: null, username: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
