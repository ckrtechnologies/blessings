import { query } from '../../shared/db/query.js';
import { mapRow } from '../../shared/db/mapRow.js';

export function createIntakeRepository(db = null) {
  return {
    async createIntakeLink(tx, { enquiryId, tokenHash, expiresAt, sentBy }) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO intake_links (enquiry_id, token_hash, expires_at, sent_by)
         VALUES ($1, $2, $3, $4)
         RETURNING id, enquiry_id, expires_at, created_at`,
        [enquiryId, tokenHash, expiresAt, sentBy]
      );
      return mapRow(rows[0]);
    },

    async findValidLinkByHash(tokenHash, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT l.id, l.enquiry_id, l.expires_at, l.used_at,
                e.child_name, e.child_age, e.parent_name, e.mobile
         FROM intake_links l
         JOIN enquiries e ON e.id = l.enquiry_id
         WHERE l.token_hash = $1
         LIMIT 1`,
        [tokenHash]
      );
      return mapRow(rows[0] || null);
    },

    async markLinkUsed(tx, linkId) {
      await query(tx || db, `UPDATE intake_links SET used_at = NOW() WHERE id = $1`, [linkId]);
    },

    async insertConsent(tx, ado) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO consents (given_by_name, method, text_version, given_at, ip, recorded_by)
         VALUES ($1, $2::consent_method, $3, $4, $5::inet, $6)
         RETURNING id, given_by_name, method, text_version, given_at`,
        [ado.given_by_name, ado.method, ado.text_version, ado.given_at, ado.ip, ado.recorded_by]
      );
      return mapRow(rows[0]);
    },

    async findIntakeByEnquiryId(enquiryId, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT i.id, i.enquiry_id, i.student_id, i.consent_id, i.child_name, i.child_age,
                i.gender, i.place, i.weight_kg, i.height_cm, i.diagnosis, i.child_aadhaar_last4,
                i.issues, i.food_allergy_details, i.medicines, i.father, i.mother,
                i.report_file_id, i.report_url, i.method, i.filled_by, i.created_at,
                c.given_by_name AS consent_by, c.given_at AS consent_at, c.method AS consent_method
         FROM intakes i
         JOIN consents c ON c.id = i.consent_id
         WHERE i.enquiry_id = $1
         LIMIT 1`,
        [enquiryId]
      );
      return mapRow(rows[0] || null);
    },

    async upsertIntake(tx, ado) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO intakes
           (enquiry_id, student_id, consent_id, child_name, child_age, gender, place,
            weight_kg, height_cm, diagnosis, child_aadhaar_last4, issues, food_allergy_details,
            medicines, father, mother, report_file_id, report_url, method, filled_by)
         VALUES
           ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, $16::jsonb, $17, $18, $19::consent_method, $20)
         ON CONFLICT (enquiry_id) DO UPDATE SET
           consent_id = EXCLUDED.consent_id,
           child_name = EXCLUDED.child_name,
           child_age = EXCLUDED.child_age,
           gender = EXCLUDED.gender,
           place = EXCLUDED.place,
           weight_kg = EXCLUDED.weight_kg,
           height_cm = EXCLUDED.height_cm,
           diagnosis = EXCLUDED.diagnosis,
           child_aadhaar_last4 = EXCLUDED.child_aadhaar_last4,
           issues = EXCLUDED.issues,
           food_allergy_details = EXCLUDED.food_allergy_details,
           medicines = EXCLUDED.medicines,
           father = EXCLUDED.father,
           mother = EXCLUDED.mother,
           report_file_id = EXCLUDED.report_file_id,
           report_url = COALESCE(EXCLUDED.report_url, intakes.report_url),
           updated_at = NOW()
         RETURNING id, enquiry_id, student_id, consent_id, child_name, diagnosis, issues, report_url, method, created_at`,
        [
          ado.enquiry_id,
          ado.student_id,
          ado.consent_id,
          ado.child_name,
          ado.child_age,
          ado.gender,
          ado.place,
          ado.weight_kg,
          ado.height_cm,
          ado.diagnosis,
          ado.child_aadhaar_last4,
          ado.issues,
          ado.food_allergy_details,
          ado.medicines,
          ado.father ? JSON.stringify(ado.father) : null,
          ado.mother ? JSON.stringify(ado.mother) : null,
          ado.report_file_id,
          ado.report_url ?? null,
          ado.method,
          ado.filled_by,
        ]
      );
      return mapRow(rows[0]);
    },

    async writeAuditLog(tx, { actorId, action, entity, entityId, ip }) {
      await query(
        tx || db,
        `INSERT INTO audit_log (actor_id, action, entity, entity_id, ip)
         VALUES ($1, $2, $3, $4, $5::inet)`,
        [actorId, action, entity, String(entityId), ip || null]
      );
    },
  };
}

export const intakeRepository = createIntakeRepository();
