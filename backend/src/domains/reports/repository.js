import { query } from '../../shared/db/query.js';
import { mapRows } from '../../shared/db/mapRow.js';

export function createReportsRepository(db = null) {
  return {
    async getDashboardMetrics(today, monthStart) {
      const [collectionsRes, duesRes, qrRes, studentsRes, apptsRes] = await Promise.all([
        query(
          db,
          `SELECT
             COALESCE(SUM(amount_paise) FILTER (WHERE received_on = $1::date), 0)::bigint AS today_paise,
             COALESCE(SUM(amount_paise) FILTER (WHERE received_on >= $2::date), 0)::bigint AS month_paise,
             COALESCE(SUM(amount_paise) FILTER (WHERE source = 'gateway' AND received_on >= $2::date), 0)::bigint AS gateway_paise,
             COALESCE(SUM(amount_paise) FILTER (WHERE source = 'upi_qr' AND received_on >= $2::date), 0)::bigint AS upi_qr_paise,
             COALESCE(SUM(amount_paise) FILTER (WHERE source = 'cash' AND received_on >= $2::date), 0)::bigint AS cash_paise
           FROM payments
           WHERE NOT excess`,
          [today, monthStart]
        ),
        query(
          db,
          `SELECT
             COALESCE(SUM(amount_paise - paid_paise) FILTER (WHERE status IN ('due', 'overdue', 'part_paid')), 0)::bigint AS due_paise,
             COUNT(*) FILTER (WHERE status = 'overdue')::int AS overdue_count
           FROM fees`
        ),
        query(
          db,
          `SELECT COUNT(*)::int AS cnt, COALESCE(SUM(amount_paise), 0)::bigint AS sum_paise
           FROM qr_proofs
           WHERE status = 'pending'`
        ),
        query(db, `SELECT COUNT(*)::int AS cnt FROM students WHERE status = 'active'`),
        query(
          db,
          `SELECT COUNT(*)::int AS cnt
           FROM owner_appointments
           WHERE (starts_at AT TIME ZONE 'Asia/Kolkata')::date = $1::date AND status <> 'cancelled'`,
          [today]
        ),
      ]);

      const c = collectionsRes.rows[0] || {};
      const d = duesRes.rows[0] || {};
      const q = qrRes.rows[0] || {};
      return {
        collections: {
          todayPaise: Number(c.today_paise || 0),
          monthPaise: Number(c.month_paise || 0),
          bySource: {
            gateway: Number(c.gateway_paise || 0),
            upi_qr: Number(c.upi_qr_paise || 0),
            cash: Number(c.cash_paise || 0),
          },
        },
        dues: {
          totalDuePaise: Number(d.due_paise || 0),
          overdueCount: Number(d.overdue_count || 0),
        },
        pendingQr: {
          count: Number(q.cnt || 0),
          sumPaise: Number(q.sum_paise || 0),
        },
        activeStudents: Number(studentsRes.rows[0]?.cnt || 0),
        todayAppointments: Number(apptsRes.rows[0]?.cnt || 0),
      };
    },

    async getCollectionsReport({ from, to }) {
      const { rows } = await query(
        db,
        `SELECT p.received_on, p.source, COALESCE(SUM(p.amount_paise), 0)::bigint AS total_paise
         FROM payments p
         WHERE p.received_on >= $1::date AND p.received_on <= $2::date
         GROUP BY p.received_on, p.source
         ORDER BY p.received_on ASC`,
        [from, to]
      );
      return mapRows(rows);
    },

    async getStaffReport(monthPrefix) {
      const { rows } = await query(
        db,
        `SELECT u.id AS user_id, u.name, u.role,
                COUNT(sa.id)::int AS days_present,
                COUNT(sa.id) FILTER (WHERE sa.late)::int AS late_days
         FROM users u
         LEFT JOIN staff_attendance sa
           ON sa.user_id = u.id AND to_char(sa.day, 'YYYY-MM') = $1
         WHERE u.role IN ('therapist', 'front_desk') AND u.status = 'active'
         GROUP BY u.id, u.name, u.role
         ORDER BY u.name ASC`,
        [monthPrefix]
      );
      return mapRows(rows);
    },
  };
}

export const reportsRepository = createReportsRepository();
