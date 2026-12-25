import { createSlice } from '@reduxjs/toolkit';

let nextId = 1;

const toastSlice = createSlice({
  name: 'toast',
  initialState: { items: [] },
  reducers: {
    pushToast(state, action) {
      const { message, tone = 'info' } = typeof action.payload === 'string'
        ? { message: action.payload }
        : action.payload || {};
      if (!message) return;
      state.items.push({ id: nextId++, message, tone });
    },
    dismissToast(state, action) {
      state.items = state.items.filter((t) => t.id !== action.payload);
    },
  },
});

export const { pushToast, dismissToast } = toastSlice.actions;
export default toastSlice.reducer;
