'use strict';
const { endpoint, body, equal, reference, HttpError } = require('../lib/http');
const { run, sendEmail } = require('../lib/worker');
const { emailEnabled, mode } = require('../lib/config');
const { orderByReference, query } = require('../lib/db');
const { readiness } = require('../lib/readiness');
const { inventory } = require('../lib/inventory');
function authorize(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !equal(req.headers.authorization, `Bearer ${secret}`)) throw new HttpError(401, 'Unauthorized');
}
const runRecoveryTest = endpoint('POST', async (req, res) => {
  authorize(req);
  if (process.env.VERCEL_ENV !== 'preview' || mode() !== 'test' || !emailEnabled()) {
    throw new HttpError(404, 'Recovery test is unavailable.');
  }
  const order = await orderByReference(reference(body(req).reference));
  if (order?.environment !== 'test' || order.status !== 'paid' || order.revoked_at) {
    throw new HttpError(404, 'Active test purchase not found.');
  }
  const now = new Date();
  const jobs = await query(`store_email_outbox?order_id=eq.${order.id}&kind=eq.recovery&state=eq.pending&next_attempt=lte.${encodeURIComponent(now.toISOString())}&order=created_at.desc&limit=1`);
  const job = jobs[0];
  if (!job) throw new HttpError(409, 'No pending recovery email for this test purchase.');
  const claimed = await query(`store_email_outbox?id=eq.${job.id}&state=eq.pending&next_attempt=lte.${encodeURIComponent(now.toISOString())}`, {
    method: 'PATCH', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ attempts: job.attempts + 1, next_attempt: new Date(now.getTime() + 300000).toISOString(), access_issued_at: job.access_issued_at || now.toISOString() })
  });
  if (!claimed.length) throw new HttpError(409, 'Recovery email was already claimed.');
  await sendEmail(claimed[0]);
  const [result] = await query(`store_email_outbox?id=eq.${job.id}&select=state`);
  if (result?.state !== 'sent') throw new HttpError(503, 'Recovery email was not sent.');
  return res.status(200).json({ sent: true });
});
const scheduled = endpoint('GET', async (req, res) => {
  authorize(req);
  if (req.query?.check === 'readiness') return res.status(200).json(await readiness());
  if (req.query?.check === 'inventory') return res.status(200).json(await inventory());
  const counts = await run();
  console.info(JSON.stringify({ event: 'payment_worker', ...counts }));
  return res.status(200).json(counts);
});
module.exports = (req, res) => (req.method === 'POST' ? runRecoveryTest : scheduled)(req, res);
