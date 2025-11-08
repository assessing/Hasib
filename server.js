const express = require('express');
const fs = require('fs');
const path = require('path');
const csv = require('csv-stringify/sync');
const { Connection, PublicKey, clusterApiUrl } = require('@solana/web3.js');

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const NETWORK = 'devnet'; // change to 'mainnet-beta' for real SOL
const connection = new Connection(clusterApiUrl(NETWORK), 'confirmed');
const RECEIVER = new PublicKey('F1Af3wPQzdd7vkbehFCLGGZVWCYV3QFkVda6hVLTXzK9');

const FILE_JSON = 'users.json';
const FILE_CSV = 'users.csv';
const LOG_FOLDER = 'logs';

if (!fs.existsSync(FILE_JSON)) fs.writeFileSync(FILE_JSON, '[]', 'utf8');
if (!fs.existsSync(FILE_CSV)) fs.writeFileSync(FILE_CSV, 'Name,Email,Phone,TXSignature,Date\n', 'utf8');
if (!fs.existsSync(LOG_FOLDER)) fs.mkdirSync(LOG_FOLDER);

function appendJson(obj) {
  const raw = fs.readFileSync(FILE_JSON, 'utf8');
  let data = [];
  try { data = JSON.parse(raw); } catch { data = []; }
  data.push(obj);
  fs.writeFileSync(FILE_JSON, JSON.stringify(data, null, 2), 'utf8');
}

function appendCsv(obj) {
  const row = [obj.name, obj.email, obj.phone, obj.txSignature, obj.date];
  const line = csv.stringify([row], { header: false });
  fs.appendFileSync(FILE_CSV, line, 'utf8');
}

app.post('/api/verify-payment', async (req, res) => {
  try {
    const { signature, userInfo } = req.body;
    const tx = await connection.getTransaction(signature, { commitment: 'confirmed' });
    if (!tx) return res.status(400).json({ error: 'Transaction not found' });

    const expectedLamports = 3 * 1_000_000_000;
    let valid = false;
    for (let i = 0; i < tx.meta.postBalances.length; i++) {
      const diff = tx.meta.postBalances[i] - tx.meta.preBalances[i];
      const accPub = tx.transaction.message.accountKeys[i].toBase58();
      if (diff === expectedLamports && accPub === RECEIVER.toBase58()) valid = true;
    }
    if (!valid) return res.status(400).json({ error: 'Invalid payment' });

    const record = { ...userInfo, txSignature: signature, date: new Date().toISOString() };
    appendJson(record);
    appendCsv(record);
    fs.writeFileSync(path.join(LOG_FOLDER, `${signature}.json`), JSON.stringify(record, null, 2));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT||3000;
app.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT} (network=${NETWORK})`);
});