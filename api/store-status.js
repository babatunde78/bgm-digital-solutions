'use strict';

const { randomUUID } = require('node:crypto');
const { body, endpoint, HttpError, sameOrigin } = require('../lib/http');
const { emailEnabled, storefrontAnalytics } = require('../lib/config');
const serviceIds = new Set(require('../config/service-offerings.json').packages.map(item => item.id).concat('other'));

const captureEvent = endpoint('POST', async (req, res) => {
  sameOrigin(req);
  const { event, productId, pageId, serviceId, contactMethod } = body(req);
  const productEvent = event === 'checkout_started' || event === 'product_viewed';
  const payrollSample = event === 'payroll_sample_opened' && productId === 'nigeria-small-employer-payroll';
  const internationalPage = event === 'international_page_viewed' && pageId === 'international';
  const serviceEvent = event === 'service_enquiry_brief_prepared' || event === 'service_enquiry_contact_opened';
  const validServiceEvent = serviceEvent && serviceIds.has(serviceId) &&
    (event !== 'service_enquiry_contact_opened' || ['email', 'whatsapp'].includes(contactMethod));
  if ((productEvent || payrollSample) && (typeof productId !== 'string' || !/^[a-z0-9-]{1,100}$/.test(productId)) ||
      (!productEvent && !payrollSample && !internationalPage && !validServiceEvent)) {
    throw new HttpError(400, 'Invalid storefront event.', 'invalid_storefront_event');
  }

  const analytics = storefrontAnalytics();
  if (!analytics) return res.status(204).end();

  const properties = productEvent || payrollSample ? { product_id: productId } : internationalPage
    ? { page_id: pageId } : {
      service_id: serviceId,
      ...(event === 'service_enquiry_contact_opened' ? { contact_method: contactMethod } : {})
    };

  const response = await fetch(analytics.host + '/i/v0/e/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: analytics.token,
      event,
      distinct_id: randomUUID(),
      properties: { ...properties, $process_person_profile: false }
    }),
    signal: AbortSignal.timeout(2500)
  });
  if (!response.ok) throw new HttpError(502, 'Could not record the storefront event.', 'analytics_unavailable');
  return res.status(204).end();
});

const getStatus = endpoint('GET', async (req, res) => res.status(200).json({ emailEnabled: emailEnabled() }));
module.exports = (req, res) => req.method === 'POST' ? captureEvent(req, res) : getStatus(req, res);
