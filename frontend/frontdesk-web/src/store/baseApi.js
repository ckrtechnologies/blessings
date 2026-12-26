import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { logout, setCredentials } from './authSlice';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

/**
 * Unwrap standard Blessings API envelope { success, data, meta? }.
 * @param {any} res
 */
export function unwrap(res) {
  if (res && typeof res === 'object' && 'data' in res) {
    return res.data;
  }
  return res;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth?.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

// Single-flight refresh mutex so concurrent 401 responses share one /auth/refresh call.
let refreshPromise = null;

async function baseQueryWithReauth(args, api, extraOptions) {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const url = typeof args === 'string' ? args : args?.url || '';
    if (url.includes('/auth/login') || url.includes('/auth/refresh')) {
      return result;
    }

    const refreshToken = api.getState().auth?.refreshToken;
    if (!refreshToken) {
      api.dispatch(logout());
      return result;
    }

    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const refreshRes = await rawBaseQuery(
            {
              url: '/auth/refresh',
              method: 'POST',
              body: { refreshToken },
            },
            api,
            extraOptions
          );
          if (refreshRes.data) {
            const payload = unwrap(refreshRes.data);
            api.dispatch(
              setCredentials({
                accessToken: payload.accessToken,
                refreshToken: payload.refreshToken ?? refreshToken,
                user: payload.user,
              })
            );
            return true;
          }
          if (refreshRes.error?.status === 401) {
            api.dispatch(logout());
          }
          return false;
        } finally {
          refreshPromise = null;
        }
      })();
    }

    const refreshed = await refreshPromise;
    if (refreshed) {
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  return result;
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Auth',
    'Enquiry',
    'EnquiryInteraction',
    'Appointment',
    'OwnerSlots',
    'Student',
    'Timetable',
    'Attendance',
    'User',
    'Guest',
    'Room',
    'TherapyType',
    'FeeSlab',
    'Holiday',
    'Settings',
    'Shift',
    'Leave',
    'Messages',
  ],
  endpoints: () => ({}),
});
