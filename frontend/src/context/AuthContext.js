/**
 * Authentication Context - Global state for auth
 */

import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('refreshToken'),
  isLoading: true,
  isAuthenticated: false
};

function authReducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'LOGIN_SUCCESS':
      localStorage.setItem('token', action.payload.token);
      localStorage.setItem('refreshToken', action.payload.refreshToken);
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        refreshToken: action.payload.refreshToken,
        isAuthenticated: true,
        isLoading: false
      };
    case 'SET_USER':
      return { ...state, user: action.payload, isAuthenticated: true, isLoading: false };
    case 'LOGOUT':
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      return { ...initialState, token: null, refreshToken: null, isLoading: false };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Load user on mount
  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      dispatch({ type: 'SET_LOADING', payload: false });
      return;
    }

    try {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      const { data } = await api.get('/auth/me');
      dispatch({ type: 'SET_USER', payload: data.data });
    } catch (err) {
      // Try refresh token
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await api.post('/auth/refresh', { refreshToken });
        localStorage.setItem('token', data.token);
        localStorage.setItem('refreshToken', data.refreshToken);
        api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;

        const userRes = await api.get('/auth/me');
        dispatch({ type: 'SET_USER', payload: userRes.data.data });
      } catch {
        dispatch({ type: 'LOGOUT' });
      }
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // Set axios auth header when token changes
  useEffect(() => {
    if (state.token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${state.token}`;
    } else {
      delete api.defaults.headers.common['Authorization'];
    }
  }, [state.token]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    dispatch({
      type: 'LOGIN_SUCCESS',
      payload: { user: data.data, token: data.token, refreshToken: data.refreshToken }
    });
    toast.success(`Welcome back, ${data.data.name}!`);
    return data;
  };

  const register = async (userData) => {
    const { data } = await api.post('/auth/register', userData);
    dispatch({
      type: 'LOGIN_SUCCESS',
      payload: { user: data.data, token: data.token, refreshToken: data.refreshToken }
    });
    toast.success('Account created successfully!');
    return data;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    dispatch({ type: 'LOGOUT' });
    toast.success('Logged out successfully.');
  };

  const updateUser = (updates) => {
    dispatch({ type: 'UPDATE_USER', payload: updates });
  };

  // Role checks
  const isAdmin = state.user?.role === 'admin';
  const isManager = ['admin', 'manager'].includes(state.user?.role);

  return (
    <AuthContext.Provider value={{
      ...state,
      login,
      register,
      logout,
      updateUser,
      isAdmin,
      isManager,
      loadUser
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export default AuthContext;
