import { createSlice } from '@reduxjs/toolkit';

function toIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function computeDateBounds(range) {
  const now = new Date();
  const today = toIso(now);
  if (range === 'today') return { from: today, to: today };
  if (range === '7days') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    return { from: toIso(start), to: today };
  }
  if (range === '30days') {
    const start = new Date(now);
    start.setDate(now.getDate() - 29);
    return { from: toIso(start), to: today };
  }
  return { from: '', to: '' };
}

const initialBounds = computeDateBounds('30days');

const filtersSlice = createSlice({
  name: 'filters',
  initialState: {
    dateRange: '30days',
    startDate: initialBounds.from,
    endDate: initialBounds.to,
  },
  reducers: {
    setDateRange(state, action) {
      const range = action.payload;
      state.dateRange = range;
      const bounds = computeDateBounds(range);
      state.startDate = bounds.from;
      state.endDate = bounds.to;
    },
  },
});

export const { setDateRange } = filtersSlice.actions;
export default filtersSlice.reducer;
