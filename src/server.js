require('dotenv').config();

const express = require('express');
const { isValidShopifyHmac } = require('./shopify-hmac');
const { loadZipcodes, normalizeZip } = require('./zipcodes');

const app = express();
const port = Number(process.env.PORT || 3000);
const shippingPercent = Number(process.env.SHIPPING_PERCENT || 0.1);
const rateName = process.env.RATE_NAME || 'ZIP 10% Shipping';
const currency = process.env.CURRENCY || 'GTQ';
const sharedSecret = process.env.SHOPIFY_SHARED_SECRET || '';

let zipcodes = loadZipcodes();

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = Buffer.from(buf);
    },
  })
);

app.get('/health', (_req, res) => {
  res.json({ ok: true, zipcodesLoaded: zipcodes.size });
});

app.post('/carrier-service/rates', (req, res) => {
  const hmacHeader = req.get('x-shopify-hmac-sha256');
  if (!isValidShopifyHmac(req.rawBody, hmacHeader, sharedSecret)) {
    return res.status(401).json({ error: 'Invalid HMAC signature' });
  }

  const rateRequest = req.body && req.body.rate ? req.body.rate : null;
  if (!rateRequest) {
    return res.status(400).json({ error: 'Invalid payload: missing rate object' });
  }

  const destinationZip = normalizeZip(rateRequest.destination && rateRequest.destination.postal_code);
  const subtotalCents = Number(rateRequest.items_subtotal_price || 0);

  if (!destinationZip || !zipcodes.has(destinationZip)) {
    // Return no rates so existing providers (e.g. CAEX) can still respond.
    return res.json({ rates: [] });
  }

  const shippingCents = Math.max(0, Math.round(subtotalCents * shippingPercent));

  return res.json({
    rates: [
      {
        service_name: rateName,
        service_code: 'zip-10-percent',
        total_price: String(shippingCents),
        description: `${Math.round(shippingPercent * 100)}% shipping for supported ZIPs`,
        currency,
      },
    ],
  });
});

app.post('/admin/reload-zips', (_req, res) => {
  zipcodes = loadZipcodes();
  res.json({ ok: true, zipcodesLoaded: zipcodes.size });
});

if (require.main === module) {
  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`ZIP shipping carrier app listening on port ${port}`);
  });
}

module.exports = app;
