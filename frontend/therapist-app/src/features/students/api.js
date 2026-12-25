import { baseApi, unwrap } from '@store/baseApi';

export const studentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTherapistStudents: builder.query({
      query: () => '/therapist/students',
      transformResponse: unwrap,
      providesTags: ['Student'],
    }),
    getTherapistStudentDetail: builder.query({
      query: (id) => `/therapist/students/${id}`,
      transformResponse: unwrap,
      providesTags: (_res, _err, id) => [{ type: 'Student', id }],
    }),
  }),
});

export const {
  useGetTherapistStudentsQuery,
  useGetTherapistStudentDetailQuery,
} = studentsApi;
