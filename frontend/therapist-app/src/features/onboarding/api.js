import { baseApi, unwrap } from '@store/baseApi';

export const onboardingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    getMe: builder.query({
      query: () => '/auth/me',
      transformResponse: unwrap,
      providesTags: ['Auth'],
    }),
    changePassword: builder.mutation({
      query: (body) => ({ url: '/auth/change-password', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    logoutApi: builder.mutation({
      query: (body) => ({ url: '/auth/logout', method: 'POST', body }),
      transformResponse: unwrap,
    }),
  }),
});

export const {
  useLoginMutation,
  useLazyGetMeQuery,
  useChangePasswordMutation,
  useLogoutApiMutation,
} = onboardingApi;
