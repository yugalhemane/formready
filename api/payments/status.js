import { paymentsReady, reply } from './_shared.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return reply(res, 405, { error: 'method_not_allowed' });
  }
  return reply(res, 200, { ready: paymentsReady() });
}
