import { baseApi } from '../../shared/store/baseApi.js';

export const admissionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEnquiries: builder.query({
      query: ({ status, q } = {}) => {
        const params = new URLSearchParams();
        params.set('limit', '100');
        if (status) params.set('status', status);
        if (q) params.set('q', q);
        return `/enquiries?${params.toString()}`;
      },
      providesTags: ['Enquiries'],
    }),
    updateEnquiry: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/enquiries/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Enquiries'],
    }),
    sendIntakeLink: builder.mutation({
      query: (id) => ({
        url: `/enquiries/${id}/intake-link`,
        method: 'POST',
      }),
      invalidatesTags: ['Enquiries'],
    }),
    getEnquiryIntake: builder.query({
      query: (id) => `/enquiries/${id}/intake`,
    }),
  }),
});

export const {
  useGetEnquiriesQuery,
  useUpdateEnquiryMutation,
  useSendIntakeLinkMutation,
  useGetEnquiryIntakeQuery,
} = admissionsApi;
