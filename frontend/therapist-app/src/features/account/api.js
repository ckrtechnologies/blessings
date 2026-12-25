import { baseApi, unwrap } from '@store/baseApi';

export const accountApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    updateAccountPassword: builder.mutation({
      query: (body) => ({ url: '/auth/change-password', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    logoutAccount: builder.mutation({
      query: (body) => ({ url: '/auth/logout', method: 'POST', body }),
      transformResponse: unwrap,
    }),
  }),
});

export const { useUpdateAccountPasswordMutation, useLogoutAccountMutation } = accountApi;
