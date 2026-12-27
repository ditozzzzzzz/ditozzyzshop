const express = require('express');
const path = require('path');
const fetch = require('node-fetch'); // atau gunakan undici jika Node 18+

const app = express();
const PORT = process.env.SERVER_PORT || 3000;

// Ganti dengan API key Moowpay kamu
const MOOWPAY_API_KEY = 'MPU_4136ebabebe28a6824c5dcf397d01193';
const MOOWPAY_BASE = 'https://api.moowpay.web.id';

app.use(express.json());
app.use(express.static(path.join(__dirname))); // serve HTML & file lain

// Proxy untuk Moowpay (biar tidak kena CORS)
app.post('/proxy/moowpay', async (req, res) => {
  try {
    const { path: apiPath, body } = req.body;
    if (!apiPath) return res.status(400).json({ error: 'path required' });

    const response = await fetch(MOOWPAY_BASE + apiPath, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + MOOWPAY_API_KEY
      },
      body: JSON.stringify(body || {})
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Proxy error', message: err.message });
  }
});

// Proxy umum (untuk Roblox / lainnya kalau diperlukan)
app.get('/proxy', async (req, res) => {
  try {
    const url = req.query.url;
    if (!url) return res.status(400).send('url required');
    const response = await fetch(url);
    const text = await response.text();
    res.set('Access-Control-Allow-Origin', '*');
    res.type(response.headers.get('content-type') || 'application/json');
    res.send(text);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Endpoint khusus Roblox username (opsional, lebih rapi)
app.get('/roblox', async (req, res) => {
  try {
    const username = req.query.username;
    if (!username) return res.status(400).json({ error: 'username required' });

    const r = await fetch('https://users.roblox.com/v1/usernames/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernames: [username], excludeBannedUsers: true })
    });
    const data = await r.json();
    res.set('Access-Control-Allow-Origin', '*');
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('Server jalan di port ' + PORT);
});
