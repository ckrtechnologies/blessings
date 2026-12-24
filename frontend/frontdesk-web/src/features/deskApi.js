import { baseApi } from '../shared/store/baseApi.js';

const unwrapOne = (res) => res?.data ?? res;
const unwrapList = (res) => {
  const d = res?.data ?? res;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.items)) return d.items;
  return [];
};

export const deskApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    fdLogin: builder.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    getMyShifts: builder.query({
      query: (month) => (month ? `/staff/me/attendance?month=${month}` : '/staff/me/attendance'),
      transformResponse: unwrapOne,
      providesTags: ['Shifts'],
    }),
    checkIn: builder.mutation({
      query: () => ({ url: '/staff/check-in', method: 'POST' }),
      invalidatesTags: ['Shifts'],
    }),
    checkOut: builder.mutation({
      query: () => ({ url: '/staff/check-out', method: 'POST' }),
      invalidatesTags: ['Shifts'],
    }),
    getEnquiries: builder.query({
      query: (status) => (status ? `/enquiries?status=${status}&limit=100` : '/enquiries?limit=100'),
      transformResponse: unwrapList,
      providesTags: ['Enquiries'],
    }),
    createEnquiry: builder.mutation({
      query: (body) => ({ url: '/enquiries', method: 'POST', body }),
      invalidatesTags: ['Enquiries', 'Appointments'],
    }),
    getOwnerSlots: builder.query({
      query: ({ date, kind = 'opd' }) => `/owner/slots?date=${date}&kind=${kind}`,
      transformResponse: unwrapOne,
    }),
    bookOpd: builder.mutation({
      query: ({ enquiryId, startsAt }) => ({
        url: `/enquiries/${enquiryId}/appointment`,
        method: 'POST',
        body: { startsAt },
      }),
      invalidatesTags: ['Appointments', 'Enquiries'],
    }),
    sendIntakeLink: builder.mutation({
      query: (enquiryId) => ({ url: `/enquiries/${enquiryId}/intake-link`, method: 'POST' }),
      invalidatesTags: ['Enquiries'],
    }),
    submitPaperIntake: builder.mutation({
      query: ({ enquiryId, body }) => ({
        url: `/enquiries/${enquiryId}/intake`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Enquiries'],
    }),
    getPublicIntake: builder.query({
      query: (token) => `/public/intake/${token}`,
      transformResponse: unwrapOne,
    }),
    submitPublicIntake: builder.mutation({
      query: ({ token, body }) => ({
        url: `/public/intake/${token}`,
        method: 'POST',
        body,
      }),
    }),
    getAppointments: builder.query({
      query: (params = {}) => {
        const qs = new URLSearchParams();
        if (params?.kind) qs.set('kind', params.kind);
        if (params?.from) qs.set('from', params.from);
        if (params?.to) qs.set('to', params.to);
        const s = qs.toString();
        return s ? `/appointments?${s}` : '/appointments';
      },
      transformResponse: unwrapList,
      providesTags: ['Appointments'],
    }),
    patchAppointment: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/appointments/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Appointments'],
    }),
    getStudents: builder.query({
      query: () => '/students?limit=100',
      transformResponse: unwrapList,
      providesTags: ['Students'],
    }),
    getStudent360: builder.query({
      query: (id) => `/students/${id}?view=360`,
      transformResponse: unwrapOne,
      providesTags: (_r, _e, id) => [{ type: 'Students', id }],
    }),
    getGuestUsers: builder.query({
      query: () => '/users/guests',
      transformResponse: unwrapList,
    }),
    getTimetable: builder.query({
      query: () => '/timetable',
      transformResponse: unwrapList,
      providesTags: ['Timetable'],
    }),
    bookSessionSlots: builder.mutation({
      query: (body) => ({ url: '/timetable/slots', method: 'POST', body }),
      invalidatesTags: ['Timetable'],
    }),
    getRooms: builder.query({
      query: () => '/rooms',
      transformResponse: unwrapList,
      providesTags: ['Masters'],
    }),
    getTherapyTypes: builder.query({
      query: () => '/therapy-types',
      transformResponse: unwrapList,
      providesTags: ['Masters'],
    }),
    getFeeSlabs: builder.query({
      query: () => '/fee-slabs',
      transformResponse: unwrapList,
      providesTags: ['Masters'],
    }),
  }),
});

export const {
  useFdLoginMutation,
  useGetMyShiftsQuery,
  useCheckInMutation,
  useCheckOutMutation,
  useGetEnquiriesQuery,
  useCreateEnquiryMutation,
  useGetOwnerSlotsQuery,
  useBookOpdMutation,
  useSendIntakeLinkMutation,
  useSubmitPaperIntakeMutation,
  useGetPublicIntakeQuery,
  useSubmitPublicIntakeMutation,
  useGetAppointmentsQuery,
  usePatchAppointmentMutation,
  useGetStudentsQuery,
  useGetStudent360Query,
  useGetGuestUsersQuery,
  useGetTimetableQuery,
  useBookSessionSlotsMutation,
  useGetRoomsQuery,
  useGetTherapyTypesQuery,
  useGetFeeSlabsQuery,
} = deskApi;
