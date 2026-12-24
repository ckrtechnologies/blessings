import { baseApi } from '../../shared/store/baseApi.js';

export const financeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDues: builder.query({
      query: (filter) => (filter ? `/dues?filter=${filter}` : '/dues'),
      providesTags: ['Dues'],
    }),
    remindFee: builder.mutation({
      query: (id) => ({ url: `/fees/${id}/remind`, method: 'POST' }),
    }),
    getQrProofs: builder.query({
      query: (status) => (status ? `/qr-proofs?status=${status}` : '/qr-proofs'),
      providesTags: ['QrProofs'],
    }),
    verifyQrProof: builder.mutation({
      query: (id) => ({ url: `/qr-proofs/${id}/verify`, method: 'POST' }),
      invalidatesTags: ['QrProofs', 'Dues', 'Receipts', 'Dashboard'],
    }),
    rejectQrProof: builder.mutation({
      query: ({ id, reason }) => ({
        url: `/qr-proofs/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['QrProofs', 'Dues', 'Dashboard'],
    }),
    recordOfflinePayment: builder.mutation({
      query: (body) => ({
        url: '/payments/offline',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Dues', 'Receipts', 'Dashboard', 'Students'],
    }),
    getReceipts: builder.query({
      query: ({ source, from, to, q } = {}) => {
        const params = new URLSearchParams();
        if (source) params.set('source', source);
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        if (q) params.set('q', q);
        const qs = params.toString();
        return qs ? `/receipts?${qs}` : '/receipts';
      },
      providesTags: ['Receipts'],
    }),
    getFeeSlabs: builder.query({
      query: () => '/fee-slabs',
      providesTags: ['Settings'],
    }),
    putFeeSlabs: builder.mutation({
      query: (body) => ({
        url: '/fee-slabs',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Settings'],
    }),
  }),
});

export const {
  useGetDuesQuery,
  useRemindFeeMutation,
  useGetQrProofsQuery,
  useVerifyQrProofMutation,
  useRejectQrProofMutation,
  useRecordOfflinePaymentMutation,
  useGetReceiptsQuery,
  useGetFeeSlabsQuery,
  usePutFeeSlabsMutation,
} = financeApi;
