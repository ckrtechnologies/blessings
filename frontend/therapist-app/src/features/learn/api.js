import { baseApi, unwrap } from '@store/baseApi';

export const learnApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getVideos: builder.query({
      query: (params = {}) => ({ url: '/videos', params }),
      transformResponse: unwrap,
      providesTags: ['Video'],
    }),
  }),
});

export const { useGetVideosQuery } = learnApi;
