import { createSlice } from '@reduxjs/toolkit';

const REFRESH_KEY = 'blessings_admin_refresh_token';
const USER_KEY = 'blessings_admin_user';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function readCookie(name) {
  try {
    const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return m ? decodeURIComponent(m[1]) : null;
  } catch {
    return null;
  }
}

function writeCookie(name, value) {
  try {
    if (value) {
      document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax`;
    } else {
      document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
  } catch {
    // ignore cookie errors
  }
}

function readStoredUser() {
  try {
    const raw = readCookie(USER_KEY) || localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readStoredRefresh() {
  try {
    return readCookie(REFRESH_KEY) || localStorage.getItem(REFRESH_KEY) || null;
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
        writeCookie(REFRESH_KEY, refreshToken);
        try {
          if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
          else localStorage.removeItem(REFRESH_KEY);
        } catch {
          // ignore storage errors
        }
      }
      if (user !== undefined) {
        state.user = user;
        const json = user ? JSON.stringify(user) : null;
        writeCookie(USER_KEY, json);
        try {
          if (json) localStorage.setItem(USER_KEY, json);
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
      const json = state.user ? JSON.stringify(state.user) : null;
      writeCookie(USER_KEY, json);
      try {
        if (json) localStorage.setItem(USER_KEY, json);
        else localStorage.removeItem(USER_KEY);
      } catch {
        // ignore storage errors
      }
    },
    logout(state) {
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
      writeCookie(REFRESH_KEY, null);
      writeCookie(USER_KEY, null);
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
