import { baseApi } from '../../shared/store/baseApi.js';

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboard: builder.query({
      query: () => '/dashboard',
      providesTags: ['Dashboard'],
    }),
    getCollections: builder.query({
      query: ({ from, to }) => {
        const params = new URLSearchParams();
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        const qs = params.toString();
        return qs ? `/reports/collections?${qs}` : '/reports/collections';
      },
      providesTags: ['Dashboard'],
    }),
  }),
});

export const { useGetDashboardQuery, useGetCollectionsQuery } = dashboardApi;
