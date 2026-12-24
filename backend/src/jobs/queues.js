/**
 * BullMQ queue registry (wired when Redis/worker jobs are added in Phase 3+).
 * @param {string} _queueName
 * @param {string} _jobName
 * @param {any} _payload
 */
export async function enqueue(_queueName, _jobName, _payload) {
  return { queued: false };
}
