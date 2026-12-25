import { baseApi, unwrap } from '@store/baseApi';

export const attendanceApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    markSessionAttendance: builder.mutation({
      query: (body) => ({ url: '/sessions/attendance', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Today', 'Attendance', 'Log', 'Student'],
    }),
    updateSessionAttendance: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/sessions/attendance/${id}`, method: 'PUT', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Today', 'Attendance', 'Log', 'Student'],
    }),
    getTherapistLog: builder.query({
      query: (month) => ({ url: '/therapist/log', params: month ? { month } : {} }),
      transformResponse: unwrap,
      providesTags: ['Log', 'Attendance'],
    }),
  }),
});

export const {
  useMarkSessionAttendanceMutation,
  useUpdateSessionAttendanceMutation,
  useGetTherapistLogQuery,
} = attendanceApi;
