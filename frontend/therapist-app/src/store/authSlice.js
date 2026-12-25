import { createSlice } from '@reduxjs/toolkit';
import { clearTokens, saveTokens } from '@utils/keychain';

const initialState = {
  accessToken: null,
  refreshToken: null,
  user: null,
  mustChangePassword: false,
  tempPassword: null,
  bootstrapped: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      const { accessToken, refreshToken, user, mustChangePassword, tempPassword } = action.payload || {};
      if (accessToken !== undefined) state.accessToken = accessToken;
      if (refreshToken !== undefined) state.refreshToken = refreshToken;
      if (user !== undefined) state.user = user;
      if (mustChangePassword !== undefined) state.mustChangePassword = !!mustChangePassword;
      if (tempPassword !== undefined) state.tempPassword = tempPassword;
      state.bootstrapped = true;
      if (state.accessToken) {
        saveTokens({
          accessToken: state.accessToken,
          refreshToken: state.refreshToken,
          user: state.user,
          mustChangePassword: state.mustChangePassword,
        });
      }
    },
    setBootstrapped(state) {
      state.bootstrapped = true;
    },
    logout(state) {
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
      state.mustChangePassword = false;
      state.tempPassword = null;
      state.bootstrapped = true;
      clearTokens();
    },
  },
});

export const { setCredentials, setBootstrapped, logout } = authSlice.actions;
export default authSlice.reducer;
