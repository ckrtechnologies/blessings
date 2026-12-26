import { baseApi, unwrap } from './baseApi';

export const deskApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ── Auth ────────────────────────────────────────────────────────────────
    login: builder.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    refreshSession: builder.mutation({
      query: (body) => ({ url: '/auth/refresh', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    logoutSession: builder.mutation({
      query: (body) => ({ url: '/auth/logout', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    getMe: builder.query({
      query: () => '/auth/me',
      transformResponse: unwrap,
      providesTags: ['Auth'],
    }),
    updateMe: builder.mutation({
      query: (body) => ({ url: '/auth/me', method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Auth'],
    }),
    uploadAvatar: builder.mutation({
      query: (body) => ({ url: '/auth/me/avatar', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Auth'],
    }),
    changePassword: builder.mutation({
      query: (body) => ({ url: '/auth/change-password', method: 'POST', body }),
      transformResponse: unwrap,
    }),

    // ── Global Search ───────────────────────────────────────────────────────
    globalSearch: builder.query({
      query: (q) => ({ url: '/search', params: { q } }),
      transformResponse: unwrap,
    }),

    // ── Enquiries & Interactions & Intake ───────────────────────────────────
    getEnquiries: builder.query({
      query: (params = {}) => ({ url: '/enquiries', params }),
      transformResponse: unwrap,
      providesTags: (res) =>
        Array.isArray(res)
          ? [...res.map((e) => ({ type: 'Enquiry', id: e.id })), { type: 'Enquiry', id: 'LIST' }]
          : [{ type: 'Enquiry', id: 'LIST' }],
    }),
    createEnquiry: builder.mutation({
      query: (body) => ({ url: '/enquiries', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Enquiry', id: 'LIST' }],
    }),
    patchEnquiry: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/enquiries/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Enquiry', id },
        { type: 'Enquiry', id: 'LIST' },
      ],
    }),
    deleteEnquiry: builder.mutation({
      query: (id) => ({ url: `/enquiries/${id}`, method: 'DELETE' }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Enquiry', id: 'LIST' }, { type: 'Appointment', id: 'LIST' }],
    }),
    uploadIntakeReport: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/enquiries/${id}/intake-report`, method: 'POST', body }),
      transformResponse: unwrap,
    }),
    getEnquiryInteractions: builder.query({
      query: (id) => `/enquiries/${id}/interactions`,
      transformResponse: unwrap,
      providesTags: (_res, _err, id) => [{ type: 'EnquiryInteraction', id }],
    }),
    addEnquiryInteraction: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/enquiries/${id}/interactions`, method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'EnquiryInteraction', id },
        { type: 'Enquiry', id },
        { type: 'Enquiry', id: 'LIST' },
      ],
    }),
    sendIntakeLink: builder.mutation({
      query: (id) => ({ url: `/enquiries/${id}/intake-link`, method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: (_res, _err, id) => [
        { type: 'Enquiry', id },
        { type: 'Enquiry', id: 'LIST' },
      ],
    }),
    getEnquiryIntake: builder.query({
      query: (id) => `/enquiries/${id}/intake`,
      transformResponse: unwrap,
      providesTags: (_res, _err, id) => [{ type: 'Enquiry', id }],
    }),
    submitPaperIntake: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/enquiries/${id}/intake`, method: 'PUT', body }),
      transformResponse: unwrap,
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Enquiry', id },
        { type: 'Enquiry', id: 'LIST' },
      ],
    }),
    getPublicIntake: builder.query({
      query: (token) => `/public/intake/${token}`,
      transformResponse: unwrap,
    }),
    submitPublicIntake: builder.mutation({
      query: ({ token, ...body }) => ({ url: `/public/intake/${token}`, method: 'POST', body }),
      transformResponse: unwrap,
    }),

    // ── Appointments & Owner Slots ──────────────────────────────────────────
    getOwnerSlots: builder.query({
      query: (params = {}) => ({ url: '/owner/slots', params }),
      transformResponse: unwrap,
      providesTags: ['OwnerSlots'],
    }),
    getOwnerAvailability: builder.query({
      query: () => '/owner/availability',
      transformResponse: unwrap,
    }),
    getAppointments: builder.query({
      query: (params = {}) => ({ url: '/appointments', params }),
      transformResponse: unwrap,
      providesTags: (res) =>
        Array.isArray(res)
          ? [...res.map((a) => ({ type: 'Appointment', id: a.id })), { type: 'Appointment', id: 'LIST' }]
          : [{ type: 'Appointment', id: 'LIST' }],
    }),
    bookEnquiryAppointment: builder.mutation({
      query: ({ enquiryId, ...body }) => ({
        url: `/enquiries/${enquiryId}/appointment`,
        method: 'POST',
        body,
      }),
      transformResponse: unwrap,
      invalidatesTags: [
        { type: 'Appointment', id: 'LIST' },
        { type: 'Enquiry', id: 'LIST' },
        'OwnerSlots',
      ],
    }),
    bookPtmAppointment: builder.mutation({
      query: (body) => ({ url: '/appointments/ptm', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Appointment', id: 'LIST' }, 'OwnerSlots'],
    }),
    patchAppointment: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/appointments/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Appointment', id: 'LIST' }, 'OwnerSlots'],
    }),
    deleteAppointment: builder.mutation({
      query: (id) => ({ url: `/appointments/${id}`, method: 'DELETE' }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Appointment', id: 'LIST' }, 'OwnerSlots'],
    }),

    // ── Students, Admission & Allocations ───────────────────────────────────
    getStudents: builder.query({
      query: (params = {}) => ({ url: '/students', params }),
      transformResponse: unwrap,
      providesTags: (res) =>
        Array.isArray(res)
          ? [...res.map((s) => ({ type: 'Student', id: s.id })), { type: 'Student', id: 'LIST' }]
          : [{ type: 'Student', id: 'LIST' }],
    }),
    getStudent: builder.query({
      query: ({ id, view }) => ({ url: `/students/${id}`, params: view ? { view } : undefined }),
      transformResponse: unwrap,
      providesTags: (_res, _err, { id }) => [{ type: 'Student', id }],
    }),
    getStudentLedger: builder.query({
      query: (id) => `/students/${id}/ledger`,
      transformResponse: unwrap,
      providesTags: (_res, _err, id) => [{ type: 'Student', id }, { type: 'Student', id: 'LIST' }],
    }),
    recordOfflinePayment: builder.mutation({
      query: ({ studentId: _studentId, ...body }) => ({ url: '/payments/offline', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: (_res, _err, { studentId }) => [
        { type: 'Student', id: studentId },
        { type: 'Student', id: 'LIST' },
      ],
    }),
    createPaymentOrder: builder.mutation({
      query: ({ studentId: _studentId, ...body }) => ({ url: '/payments/orders', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: (_res, _err, { studentId }) => [{ type: 'Student', id: studentId }],
    }),
    getPaymentOrder: builder.query({
      query: (id) => `/payments/orders/${id}`,
      transformResponse: unwrap,
    }),
    getStudentAttendance: builder.query({
      query: (id) => `/students/${id}/attendance`,
      transformResponse: unwrap,
      providesTags: (_res, _err, id) => [{ type: 'Student', id }, { type: 'Student', id: 'LIST' }],
    }),
    getAttendanceList: builder.query({
      query: (params = {}) => ({ url: '/attendance', params }),
      transformResponse: unwrap,
      providesTags: ['StaffAttendance'],
    }),
    admitStudent: builder.mutation({
      query: (body) => ({ url: '/students', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [
        { type: 'Student', id: 'LIST' },
        { type: 'Enquiry', id: 'LIST' },
        { type: 'Timetable', id: 'LIST' },
        { type: 'Guest', id: 'LIST' },
      ],
    }),
    updateStudent: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/students/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Student', id },
        { type: 'Student', id: 'LIST' },
      ],
    }),
    replaceEnrolments: builder.mutation({
      query: ({ id, enrolments }) => ({ url: `/students/${id}/enrolments`, method: 'PUT', body: enrolments }),
      transformResponse: unwrap,
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Student', id },
        { type: 'Student', id: 'LIST' },
        { type: 'Timetable', id: 'LIST' },
      ],
    }),
    deleteStudent: builder.mutation({
      query: (id) => ({ url: `/students/${id}`, method: 'DELETE' }),
      transformResponse: unwrap,
      invalidatesTags: (_res, _err, id) => [
        { type: 'Student', id },
        { type: 'Student', id: 'LIST' },
        { type: 'Timetable', id: 'LIST' },
        { type: 'Enquiry', id: 'LIST' },
      ],
    }),

    // ── Timetable & Sessions ────────────────────────────────────────────────
    getTimetable: builder.query({
      query: (params = {}) => ({ url: '/timetable', params }),
      transformResponse: unwrap,
      providesTags: [{ type: 'Timetable', id: 'LIST' }],
    }),
    createTimetableSlots: builder.mutation({
      query: (body) => ({ url: '/timetable/slots', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Timetable', id: 'LIST' }],
    }),
    patchTimetableSlot: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/timetable/slots/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Timetable', id: 'LIST' }],
    }),

    // ── Users (Therapists & Guests) ─────────────────────────────────────────
    getUsers: builder.query({
      query: (params = {}) => ({ url: '/users', params }),
      transformResponse: unwrap,
      providesTags: [{ type: 'User', id: 'LIST' }],
    }),
    getGuestUsers: builder.query({
      query: () => '/users/guests',
      transformResponse: unwrap,
      providesTags: [{ type: 'Guest', id: 'LIST' }],
    }),
    createUser: builder.mutation({
      query: (body) => ({ url: '/users', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'User', id: 'LIST' }],
    }),
    patchUser: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/users/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'User', id: 'LIST' }],
    }),

    // ── Management Masters (Rooms, Specialities, Fee Slabs, Holidays) ───────
    getRooms: builder.query({
      query: () => '/rooms',
      transformResponse: unwrap,
      providesTags: [{ type: 'Room', id: 'LIST' }],
    }),
    createRoom: builder.mutation({
      query: (body) => ({ url: '/rooms', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Room', id: 'LIST' }],
    }),
    patchRoom: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/rooms/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Room', id: 'LIST' }],
    }),
    getTherapyTypes: builder.query({
      query: () => '/therapy-types',
      transformResponse: unwrap,
      providesTags: [{ type: 'TherapyType', id: 'LIST' }],
    }),
    createTherapyType: builder.mutation({
      query: (body) => ({ url: '/therapy-types', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'TherapyType', id: 'LIST' }],
    }),
    patchTherapyType: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/therapy-types/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'TherapyType', id: 'LIST' }],
    }),
    getFeeSlabs: builder.query({
      query: () => '/fee-slabs',
      transformResponse: unwrap,
      providesTags: [{ type: 'FeeSlab', id: 'LIST' }],
    }),
    getHolidays: builder.query({
      query: () => '/holidays',
      transformResponse: unwrap,
      providesTags: [{ type: 'Holiday', id: 'LIST' }],
    }),
    getSettings: builder.query({
      query: () => '/settings',
      transformResponse: unwrap,
      providesTags: ['Settings'],
    }),

    // ── Staff Shifts & Leave ────────────────────────────────────────────────
    staffCheckIn: builder.mutation({
      query: () => ({ url: '/staff/check-in', method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: ['Shift'],
    }),
    staffCheckOut: builder.mutation({
      query: () => ({ url: '/staff/check-out', method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: ['Shift'],
    }),
    getMyAttendance: builder.query({
      query: (params = {}) => ({ url: '/staff/me/attendance', params }),
      transformResponse: unwrap,
      providesTags: ['Shift'],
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
    getMyChats: builder.query({
      query: () => '/messages/chats',
      transformResponse: unwrap,
      providesTags: ['Messages'],
    }),
    getChatContacts: builder.query({
      query: () => '/messages/contacts',
      transformResponse: unwrap,
      providesTags: ['Messages'],
    }),
    getChatThread: builder.query({
      query: (peerId) => `/messages/thread/${peerId}`,
      transformResponse: unwrap,
      providesTags: ['Messages'],
    }),
    sendChatMessage: builder.mutation({
      query: (body) => ({ url: '/messages', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Messages'],
    }),
    registerDeviceToken: builder.mutation({
      query: (body) => ({ url: '/messages/device-token', method: 'POST', body }),
      transformResponse: unwrap,
    }),
  }),
});

export const {
  useLoginMutation,
  useRefreshSessionMutation,
  useLogoutSessionMutation,
  useGetMeQuery,
  useUpdateMeMutation,
  useUploadAvatarMutation,
  useChangePasswordMutation,
  useLazyGlobalSearchQuery,
  useGetEnquiriesQuery,
  useCreateEnquiryMutation,
  usePatchEnquiryMutation,
  useDeleteEnquiryMutation,
  useUploadIntakeReportMutation,
  useGetEnquiryInteractionsQuery,
  useAddEnquiryInteractionMutation,
  useSendIntakeLinkMutation,
  useGetEnquiryIntakeQuery,
  useSubmitPaperIntakeMutation,
  useGetPublicIntakeQuery,
  useSubmitPublicIntakeMutation,
  useGetOwnerSlotsQuery,
  useGetOwnerAvailabilityQuery,
  useGetAppointmentsQuery,
  useBookEnquiryAppointmentMutation,
  useBookPtmAppointmentMutation,
  usePatchAppointmentMutation,
  useDeleteAppointmentMutation,
  useGetStudentsQuery,
  useGetStudentQuery,
  useGetStudentLedgerQuery,
  useRecordOfflinePaymentMutation,
  useCreatePaymentOrderMutation,
  useLazyGetPaymentOrderQuery,
  useGetStudentAttendanceQuery,
  useGetAttendanceListQuery,
  useAdmitStudentMutation,
  useUpdateStudentMutation,
  useReplaceEnrolmentsMutation,
  useDeleteStudentMutation,
  useGetTimetableQuery,
  useCreateTimetableSlotsMutation,
  usePatchTimetableSlotMutation,
  useGetUsersQuery,
  useGetGuestUsersQuery,
  useCreateUserMutation,
  usePatchUserMutation,
  useGetRoomsQuery,
  useCreateRoomMutation,
  usePatchRoomMutation,
  useGetTherapyTypesQuery,
  useCreateTherapyTypeMutation,
  usePatchTherapyTypeMutation,
  useGetFeeSlabsQuery,
  useGetHolidaysQuery,
  useGetSettingsQuery,
  useStaffCheckInMutation,
  useStaffCheckOutMutation,
  useGetMyAttendanceQuery,
  useGetMyLeaveQuery,
  useApplyLeaveMutation,
  useGetMyChatsQuery,
  useGetChatContactsQuery,
  useGetChatThreadQuery,
  useSendChatMessageMutation,
  useRegisterDeviceTokenMutation,
} = deskApi;
