const fs = require('fs');
const path = require('path');

function normalizeZip(value) {
  return String(value || '').trim();
}

function loadZipcodes() {
  const filePath = path.join(__dirname, '..', 'data', 'zipcodes.json');
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new Error('data/zipcodes.json must be an array of zip strings');
  }

  const normalized = parsed
    .map(normalizeZip)
    .filter(Boolean);

  return new Set(normalized);
}

module.exports = {
  loadZipcodes,
  normalizeZip,
};
