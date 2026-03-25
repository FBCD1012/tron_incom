const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const express = require('express');
const cors = require('cors');
const { TronWeb } = require('tronweb');
const { createMerchantRecord } = require('./merchantStore');
const os = require('os');

const PORT = process.env.PORT ? Number(process.env.PORT) : 8787;
const TRON_FULL_HOST = process.env.TRON_FULL_HOST || 'https://nile.trongrid.io';

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

function getLanIPv4() {
  const nets = os.networkInterfaces();
  for (const ifname of Object.keys(nets)) {
    for (const net of nets[ifname] || []) {
      if (net && net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

app.get('/api/meta', (_req, res) => {
  const lanIp = getLanIPv4();
  res.json({
    lanIp,
    suggestedDappOrigin: lanIp ? `http://${lanIp}:5173` : null,
    companyWallet: process.env.COMPANY_WALLET || process.env.FEE_WALLET
  });
});

app.post('/api/merchants', async (_req, res) => {
  try {
    const tronWeb = new TronWeb({ fullHost: TRON_FULL_HOST });
    const account = await tronWeb.createAccount();

    const allowPrivateKey =
      process.env.ALLOW_PRIVATE_KEY_RESPONSE === 'true' && process.env.NODE_ENV !== 'production';

    if (!process.env.MERCHANT_KEY_ENCRYPTION_KEY && !allowPrivateKey) {
      res.status(500).json({ error: 'missing_merchant_key_encryption_key' });
      return;
    }

    const merchant = createMerchantRecord({
      address: account.address.base58,
      privateKey: account.privateKey
    });

    res.json({
      merchantId: merchant.id,
      address: merchant.address,
      createdAt: merchant.createdAt,
      ...(allowPrivateKey ? { privateKey: account.privateKey } : {})
    });
  } catch (e) {
    res.status(500).json({ error: 'create_merchant_failed' });
  }
});

app.listen(PORT, () => {
  process.stdout.write(`backend listening on http://localhost:${PORT}\n`);
});
