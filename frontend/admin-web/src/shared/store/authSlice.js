import { createSlice } from '@reduxjs/toolkit';

const REFRESH_KEY = 'blessings_admin_refresh_token';
const USER_KEY = 'blessings_admin_user';

function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const initialState = {
  accessToken: null,
  refreshToken: localStorage.getItem(REFRESH_KEY) || null,
  user: loadUser(),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      const { accessToken, refreshToken, user } = action.payload;
      state.accessToken = accessToken;
      if (refreshToken !== undefined) {
        state.refreshToken = refreshToken;
        if (refreshToken) {
          localStorage.setItem(REFRESH_KEY, refreshToken);
        } else {
          localStorage.removeItem(REFRESH_KEY);
        }
      }
      if (user !== undefined) {
        state.user = user;
        if (user) {
          localStorage.setItem(USER_KEY, JSON.stringify(user));
        } else {
          localStorage.removeItem(USER_KEY);
        }
      }
    },
    logout(state) {
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
      localStorage.removeItem(REFRESH_KEY);
      localStorage.removeItem(USER_KEY);
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
