import { baseApi, unwrap } from './baseApi';

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    refreshSession: builder.mutation({
      query: (body) => ({ url: '/auth/refresh', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    logoutApi: builder.mutation({
      query: (body) => ({ url: '/auth/logout', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    getMe: builder.query({
      query: () => '/auth/me',
      transformResponse: unwrap,
      providesTags: ['Auth'],
    }),
    getDashboard: builder.query({
      query: (params = {}) => ({ url: '/dashboard', params }),
      transformResponse: unwrap,
      providesTags: ['Dashboard', 'Fee', 'QrProof', 'Receipt'],
    }),
    getCollectionsReport: builder.query({
      query: (params = {}) => ({ url: '/reports/collections', params }),
      transformResponse: unwrap,
      providesTags: ['Report', 'Receipt'],
    }),
    getStudents: builder.query({
      query: (params = {}) => ({ url: '/students', params }),
      transformResponse: unwrap,
      providesTags: ['Student'],
    }),
    getStudentLedger: builder.query({
      query: (id) => `/students/${id}/ledger`,
      transformResponse: unwrap,
      providesTags: (_res, _err, id) => [{ type: 'Student', id }, 'Fee', 'Receipt'],
    }),
    getDues: builder.query({
      query: (params = {}) => ({ url: '/dues', params }),
      transformResponse: unwrap,
      providesTags: ['Fee'],
    }),
    sendFeeReminder: builder.mutation({
      query: (feeId) => ({ url: `/fees/${feeId}/remind`, method: 'POST' }),
      transformResponse: unwrap,
    }),
    getQrProofs: builder.query({
      query: (params = {}) => ({ url: '/qr-proofs', params }),
      transformResponse: unwrap,
      providesTags: ['QrProof'],
    }),
    verifyQrProof: builder.mutation({
      query: (id) => ({ url: `/qr-proofs/${id}/verify`, method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: ['QrProof', 'Fee', 'Receipt', 'Dashboard', 'Report', 'Student'],
    }),
    rejectQrProof: builder.mutation({
      query: ({ id, reason }) => ({ url: `/qr-proofs/${id}/reject`, method: 'POST', body: { reason } }),
      transformResponse: unwrap,
      invalidatesTags: ['QrProof', 'Fee', 'Dashboard'],
    }),
    recordOfflinePayment: builder.mutation({
      query: (body) => ({ url: '/payments/offline', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Fee', 'Receipt', 'Dashboard', 'Report', 'Student'],
    }),
    createPaymentOrder: builder.mutation({
      query: (body) => ({ url: '/payments/orders', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Fee', 'Dashboard', 'Student'],
    }),
    getReceipts: builder.query({
      query: (params = {}) => ({ url: '/receipts', params }),
      transformResponse: unwrap,
      providesTags: ['Receipt'],
    }),
    getFeeSlabs: builder.query({
      query: () => '/fee-slabs',
      transformResponse: unwrap,
      providesTags: ['Fee'],
    }),
    replaceFeeSlabs: builder.mutation({
      query: (body) => ({ url: '/fee-slabs', method: 'PUT', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Fee'],
    }),
    getAppointments: builder.query({
      query: (params = {}) => ({ url: '/appointments', params }),
      transformResponse: unwrap,
      providesTags: ['Appointment'],
    }),
    getSettings: builder.query({
      query: () => '/settings',
      transformResponse: unwrap,
      providesTags: ['Settings'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRefreshSessionMutation,
  useLogoutApiMutation,
  useGetMeQuery,
  useGetDashboardQuery,
  useGetCollectionsReportQuery,
  useGetStudentsQuery,
  useGetStudentLedgerQuery,
  useGetDuesQuery,
  useSendFeeReminderMutation,
  useGetQrProofsQuery,
  useVerifyQrProofMutation,
  useRejectQrProofMutation,
  useRecordOfflinePaymentMutation,
  useCreatePaymentOrderMutation,
  useGetReceiptsQuery,
  useGetFeeSlabsQuery,
  useReplaceFeeSlabsMutation,
  useGetAppointmentsQuery,
  useGetSettingsQuery,
} = adminApi;
