import { createSlice } from '@reduxjs/toolkit';

const REFRESH_KEY = 'blessings_admin_refresh_token';
const USER_KEY = 'blessings_admin_user';

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readStoredRefresh() {
  try {
    return localStorage.getItem(REFRESH_KEY) || null;
  } catch {
    return null;
  }
}

const initialState = {
  accessToken: null,
  refreshToken: readStoredRefresh(),
  user: readStoredUser(),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      const { accessToken, refreshToken, user } = action.payload || {};
      if (accessToken !== undefined) state.accessToken = accessToken;
      if (refreshToken !== undefined) {
        state.refreshToken = refreshToken;
        try {
          if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
          else localStorage.removeItem(REFRESH_KEY);
        } catch {
          // ignore storage errors
        }
      }
      if (user !== undefined) {
        state.user = user;
        try {
          if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
          else localStorage.removeItem(USER_KEY);
        } catch {
          // ignore storage errors
        }
      }
    },
    setAccessToken(state, action) {
      state.accessToken = action.payload || null;
    },
    setUser(state, action) {
      state.user = action.payload || null;
      try {
        if (state.user) localStorage.setItem(USER_KEY, JSON.stringify(state.user));
        else localStorage.removeItem(USER_KEY);
      } catch {
        // ignore storage errors
      }
    },
    logout(state) {
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
      try {
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(USER_KEY);
      } catch {
        // ignore storage errors
      }
    },
  },
});

export const { setCredentials, setAccessToken, setUser, logout } = authSlice.actions;
export default authSlice.reducer;
