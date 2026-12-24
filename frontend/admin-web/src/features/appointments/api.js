import { baseApi } from '../../shared/store/baseApi.js';

export const appointmentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAppointments: builder.query({
      query: ({ from, to, kind } = {}) => {
        const params = new URLSearchParams();
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        if (kind) params.set('kind', kind);
        const qs = params.toString();
        return qs ? `/appointments?${qs}` : '/appointments';
      },
      providesTags: ['Appointments'],
    }),
    patchAppointment: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/appointments/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Appointments', 'Dashboard'],
    }),
    getAvailability: builder.query({
      query: () => '/owner/availability',
      providesTags: ['Settings'],
    }),
    updateAvailability: builder.mutation({
      query: (body) => ({
        url: '/owner/availability',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Settings'],
    }),
    getHolidays: builder.query({
      query: () => '/holidays',
      providesTags: ['Settings'],
    }),
    createHoliday: builder.mutation({
      query: (body) => ({
        url: '/holidays',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Settings'],
    }),
    deleteHoliday: builder.mutation({
      query: (id) => ({
        url: `/holidays/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Settings'],
    }),
  }),
});

export const {
  useGetAppointmentsQuery,
  usePatchAppointmentMutation,
  useGetAvailabilityQuery,
  useUpdateAvailabilityMutation,
  useGetHolidaysQuery,
  useCreateHolidayMutation,
  useDeleteHolidayMutation,
} = appointmentsApi;
