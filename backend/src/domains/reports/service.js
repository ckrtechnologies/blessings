import { todayIST } from '../../shared/utils/dates.js';
import { reportsRepository } from './repository.js';

export function createReportsService(repo = reportsRepository) {
  return {
    async getDashboard() {
      const today = todayIST();
      const monthStart = `${today.slice(0, 7)}-01`;
      return repo.getDashboardMetrics(today, monthStart);
    },

    async getCollectionsReport({ from, to }) {
      const today = todayIST();
      const fromDate = from || `${today.slice(0, 7)}-01`;
      const toDate = to || today;
      const rows = await repo.getCollectionsReport({ from: fromDate, to: toDate });

      const bySource = { gateway: 0, upi_qr: 0, cash: 0, other: 0 };
      let totalPaise = 0;

      for (const r of rows) {
        const amt = Number(r.totalPaise || 0);
        totalPaise += amt;
        if (r.source === 'gateway' || r.source === 'upi_qr' || r.source === 'cash') {
          bySource[r.source] += amt;
        } else {
          bySource.other += amt;
        }
      }

      return { from: fromDate, to: toDate, bySource, byDay: rows, totalPaise };
    },

    async getStaffReport(month) {
      const monthPrefix = month || todayIST().slice(0, 7);
      const rows = await repo.getStaffReport(monthPrefix);
      return { month: monthPrefix, rows };
    },
  };
}

export const reportsService = createReportsService();
