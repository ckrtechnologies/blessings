import { createSlice } from '@reduxjs/toolkit';

function todayIst() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

export function computeRangeBounds(range, customFrom = '', customTo = '') {
  const today = todayIst();
  if (range === 'today') return { from: today, to: today };
  if (range === 'this_week') {
    const dt = new Date(`${today}T12:00:00Z`);
    const dow = (dt.getUTCDay() + 6) % 7;
    const mon = new Date(dt);
    mon.setUTCDate(dt.getUTCDate() - dow);
    const sat = new Date(mon);
    sat.setUTCDate(mon.getUTCDate() + 5);
    return { from: mon.toISOString().slice(0, 10), to: sat.toISOString().slice(0, 10) };
  }
  if (range === 'this_month') {
    const [y, m] = today.split('-').map(Number);
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return {
      from: `${y}-${String(m).padStart(2, '0')}-01`,
      to: `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
    };
  }
  if (range === 'custom') return { from: customFrom, to: customTo };
  return { from: '', to: '' };
}

const initialState = {
  dateRange: 'this_month',
  ...computeRangeBounds('this_month'),
};

const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setDateRange(state, action) {
      const { range, from, to } =
        typeof action.payload === 'string' ? { range: action.payload } : action.payload || {};
      state.dateRange = range || 'this_month';
      const bounds = computeRangeBounds(state.dateRange, from, to);
      state.from = bounds.from;
      state.to = bounds.to;
    },
  },
});

export const { setDateRange } = filtersSlice.actions;
export default filtersSlice.reducer;
