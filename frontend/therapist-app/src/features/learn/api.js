import { baseApi, unwrap } from '@store/baseApi';

export const learnApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getVideos: builder.query({
      query: (params = {}) => ({ url: '/videos', params }),
      transformResponse: unwrap,
      providesTags: ['Video'],
    }),
    getPlaylists: builder.query({
      query: () => ({ url: '/videos/playlists' }),
      transformResponse: unwrap,
      providesTags: ['Video'],
    }),
    getPlaylistVideos: builder.query({
      query: (playlistId) => ({ url: `/videos/playlists/${encodeURIComponent(playlistId)}` }),
      transformResponse: unwrap,
    }),
  }),
});

export const {
  useGetVideosQuery,
  useGetPlaylistsQuery,
  useLazyGetPlaylistVideosQuery,
} = learnApi;
