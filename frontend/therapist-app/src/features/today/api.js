import { baseApi, unwrap } from '@store/baseApi';

export const todayApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTherapistToday: builder.query({
      query: () => '/therapist/today',
      transformResponse: unwrap,
      providesTags: ['Today', 'Attendance'],
    }),
    getMyStaffAttendance: builder.query({
      query: (month) => ({ url: '/staff/me/attendance', params: month ? { month } : {} }),
      transformResponse: unwrap,
      providesTags: ['Today'],
    }),
    staffCheckIn: builder.mutation({
      query: () => ({ url: '/staff/check-in', method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: ['Today'],
    }),
    staffCheckOut: builder.mutation({
      query: () => ({ url: '/staff/check-out', method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: ['Today'],
    }),
  }),
});

export const {
  useGetTherapistTodayQuery,
  useGetMyStaffAttendanceQuery,
  useStaffCheckInMutation,
  useStaffCheckOutMutation,
} = todayApi;
