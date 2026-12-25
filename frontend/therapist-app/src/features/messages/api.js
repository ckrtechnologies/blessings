import { baseApi, unwrap } from '@store/baseApi';

export const messagesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
  useGetMyChatsQuery,
  useGetChatContactsQuery,
  useGetChatThreadQuery,
  useSendChatMessageMutation,
  useRegisterDeviceTokenMutation,
} = messagesApi;
