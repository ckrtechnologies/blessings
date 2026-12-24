import { baseApi } from '../../shared/store/baseApi.js';

export const sessionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTimetable: builder.query({
      query: ({ weekday, studentId, therapistId, on } = {}) => {
        const params = new URLSearchParams();
        if (weekday) params.set('weekday', String(weekday));
        if (studentId) params.set('studentId', studentId);
        if (therapistId) params.set('therapistId', therapistId);
        if (on) params.set('on', on);
        const qs = params.toString();
        return qs ? `/timetable?${qs}` : '/timetable';
      },
      providesTags: ['Students'],
    }),
    getAttendanceReport: builder.query({
      query: (month) => (month ? `/reports/attendance?month=${month}` : '/reports/attendance'),
    }),
  }),
});

export const { useGetTimetableQuery, useGetAttendanceReportQuery } = sessionsApi;
