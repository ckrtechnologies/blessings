import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from './baseApi.js';
import authReducer from './authSlice.js';
import filtersReducer from './filtersSlice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    filters: filtersReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
});
