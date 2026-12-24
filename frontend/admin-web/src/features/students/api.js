import { baseApi } from '../../shared/store/baseApi.js';

export const studentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStudents: builder.query({
      query: ({ status, q } = {}) => {
        const params = new URLSearchParams();
        params.set('limit', '100');
        if (status) params.set('status', status);
        if (q) params.set('q', q);
        return `/students?${params.toString()}`;
      },
      providesTags: ['Students'],
    }),
    getStudentDetail: builder.query({
      query: (id) => `/students/${id}?view=full`,
      providesTags: (_r, _e, id) => [{ type: 'Students', id }],
    }),
    getStudentLedger: builder.query({
      query: (id) => `/students/${id}/ledger`,
      providesTags: (_r, _e, id) => [{ type: 'Students', id }],
    }),
    admitStudent: builder.mutation({
      query: (body) => ({
        url: '/students',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Students', 'Enquiries', 'Dashboard'],
    }),
    updateStudent: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/students/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => ['Students', { type: 'Students', id }],
    }),
    replaceEnrolments: builder.mutation({
      query: ({ id, items }) => ({
        url: `/students/${id}/enrolments`,
        method: 'PUT',
        body: items,
      }),
      invalidatesTags: (_r, _e, { id }) => ['Students', { type: 'Students', id }],
    }),
    getGuestUsers: builder.query({
      query: () => '/users/guests',
      providesTags: ['Users'],
    }),
    getTherapyTypes: builder.query({
      query: () => '/therapy-types',
      providesTags: ['Settings'],
    }),
    getTherapists: builder.query({
      query: () => '/users?role=therapist',
      providesTags: ['Users'],
    }),
  }),
});

export const {
  useGetStudentsQuery,
  useGetStudentDetailQuery,
  useGetStudentLedgerQuery,
  useAdmitStudentMutation,
  useUpdateStudentMutation,
  useReplaceEnrolmentsMutation,
  useGetGuestUsersQuery,
  useGetTherapyTypesQuery,
  useGetTherapistsQuery,
} = studentsApi;
