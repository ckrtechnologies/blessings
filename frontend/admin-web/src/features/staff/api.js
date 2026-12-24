import { baseApi } from '../../shared/store/baseApi.js';

export const staffAdminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllUsers: builder.query({
      query: (role) => (role ? `/users?role=${role}` : '/users'),
      providesTags: ['Users'],
    }),
    createUser: builder.mutation({
      query: (body) => ({ url: '/users', method: 'POST', body }),
      invalidatesTags: ['Users'],
    }),
    updateUser: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/users/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Users'],
    }),
    resetUserPassword: builder.mutation({
      query: ({ id, newPassword }) => ({
        url: `/users/${id}/reset-password`,
        method: 'POST',
        body: { newPassword },
      }),
    }),
    getStaffBoard: builder.query({
      query: (date) => (date ? `/staff/attendance?date=${date}` : '/staff/attendance'),
    }),
    getLeaveRequests: builder.query({
      query: (status) => (status ? `/leave-requests?status=${status}` : '/leave-requests'),
      providesTags: ['Leave'],
    }),
    decideLeaveRequest: builder.mutation({
      query: ({ id, decision, note }) => ({
        url: `/leave-requests/${id}/decide`,
        method: 'POST',
        body: { decision, note },
      }),
      invalidatesTags: ['Leave'],
    }),
    getLeavePolicy: builder.query({
      query: () => '/leave-policy',
      providesTags: ['Leave'],
    }),
    putLeavePolicy: builder.mutation({
      query: (body) => ({ url: '/leave-policy', method: 'PUT', body }),
      invalidatesTags: ['Leave'],
    }),
    createTherapyType: builder.mutation({
      query: (body) => ({ url: '/therapy-types', method: 'POST', body }),
      invalidatesTags: ['Settings'],
    }),
    updateTherapyType: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/therapy-types/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Settings'],
    }),
    getVideos: builder.query({
      query: () => '/videos?all=1',
      providesTags: ['Videos'],
    }),
    patchVideo: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/videos/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Videos'],
    }),
    syncVideos: builder.mutation({
      query: () => ({ url: '/videos/sync', method: 'POST' }),
      invalidatesTags: ['Videos'],
    }),
    getSettings: builder.query({
      query: () => '/settings',
      providesTags: ['Settings'],
    }),
    patchSettings: builder.mutation({
      query: (body) => ({ url: '/settings', method: 'PATCH', body }),
      invalidatesTags: ['Settings'],
    }),
  }),
});

export const {
  useGetAllUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useResetUserPasswordMutation,
  useGetStaffBoardQuery,
  useGetLeaveRequestsQuery,
  useDecideLeaveRequestMutation,
  useGetLeavePolicyQuery,
  usePutLeavePolicyMutation,
  useCreateTherapyTypeMutation,
  useUpdateTherapyTypeMutation,
  useGetVideosQuery,
  usePatchVideoMutation,
  useSyncVideosMutation,
  useGetSettingsQuery,
  usePatchSettingsMutation,
} = staffAdminApi;
