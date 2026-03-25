const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.resolve(__dirname, '../data');
const DATA_FILE = path.resolve(DATA_DIR, 'merchants.json');

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({ merchants: [] }, null, 2));
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeStore(store) {
  ensureStore();
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

function getKeyBytes() {
  const key = process.env.MERCHANT_KEY_ENCRYPTION_KEY;
  if (!key) return null;
  return crypto.createHash('sha256').update(key).digest();
}

function encryptIfPossible(plaintext) {
  const key = getKeyBytes();
  if (!key) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    v: 1,
    alg: 'aes-256-gcm',
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    data: enc.toString('hex')
  };
}

function createMerchantRecord({ address, privateKey }) {
  const store = readStore();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const encryptedPrivateKey = privateKey ? encryptIfPossible(privateKey) : null;
  const merchant = { id, address, createdAt, encryptedPrivateKey };
  store.merchants.push(merchant);
  writeStore(store);
  return merchant;
}

module.exports = {
  createMerchantRecord
};

