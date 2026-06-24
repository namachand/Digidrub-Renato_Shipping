const crypto = require('crypto');

function isValidShopifyHmac(rawBodyBuffer, hmacHeader, sharedSecret) {
  if (!hmacHeader || !sharedSecret) {
    return false;
  }

  const generated = crypto
    .createHmac('sha256', sharedSecret)
    .update(rawBodyBuffer)
    .digest('base64');

  try {
    return crypto.timingSafeEqual(Buffer.from(generated), Buffer.from(hmacHeader));
  } catch {
    return false;
  }
}

module.exports = {
  isValidShopifyHmac,
};
