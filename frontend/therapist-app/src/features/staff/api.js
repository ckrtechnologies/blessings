import { baseApi, unwrap } from '@store/baseApi';

export const staffApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyStaffAttendanceLog: builder.query({
      query: (month) => ({ url: '/staff/me/attendance', params: month ? { month } : {} }),
      transformResponse: unwrap,
      providesTags: ['Today'],
    }),
    getMyLeave: builder.query({
      query: () => '/staff/me/leave',
      transformResponse: unwrap,
      providesTags: ['Leave'],
    }),
    applyLeave: builder.mutation({
      query: (body) => ({ url: '/staff/me/leave', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Leave'],
    }),
  }),
});

export const { useGetMyStaffAttendanceLogQuery, useGetMyLeaveQuery, useApplyLeaveMutation } = staffApi;
