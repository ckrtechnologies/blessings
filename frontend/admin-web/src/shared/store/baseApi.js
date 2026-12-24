import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { logout, setCredentials } from './authSlice.js';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000/api/v1';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE,
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth?.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const refreshToken = api.getState().auth?.refreshToken;
    if (refreshToken) {
      const refreshRes = await rawBaseQuery(
        {
          url: '/auth/refresh',
          method: 'POST',
          body: { refreshToken },
        },
        api,
        extraOptions
      );

      if (refreshRes.data?.success && refreshRes.data?.data?.accessToken) {
        api.dispatch(setCredentials(refreshRes.data.data));
        result = await rawBaseQuery(args, api, extraOptions);
      } else {
        api.dispatch(logout());
      }
    } else {
      api.dispatch(logout());
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Dashboard',
    'Students',
    'Enquiries',
    'Appointments',
    'Users',
    'Settings',
    'Dues',
    'QrProofs',
    'Receipts',
    'Leave',
    'Videos',
  ],
  endpoints: () => ({}),
});
