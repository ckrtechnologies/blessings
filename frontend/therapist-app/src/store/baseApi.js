import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { env } from '@config/env';
import { logout, setCredentials } from './authSlice';

export function unwrap(res) {
  if (res && typeof res === 'object' && 'data' in res) {
    return res.data;
  }
  return res;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.apiBaseUrl,
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth?.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

let refreshPromise = null;

async function baseQueryWithReauth(args, api, extraOptions) {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const refreshToken = api.getState().auth?.refreshToken;
    if (!refreshToken) {
      api.dispatch(logout());
      return result;
    }

    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const refreshRes = await rawBaseQuery(
            { url: '/auth/refresh', method: 'POST', body: { refreshToken } },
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
          api.dispatch(logout());
          return false;
        } finally {
          refreshPromise = null;
        }
      })();
    }

    const ok = await refreshPromise;
    if (ok) {
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  return result;
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Auth', 'Today', 'Student', 'Attendance', 'Log', 'Leave', 'Video', 'Messages'],
  endpoints: () => ({}),
});
