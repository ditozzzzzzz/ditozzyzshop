const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || process.env.SERVER_PORT || 3000;
const MOOWPAY_API_KEY = 'MPU_4136ebabebe28a6824c5dcf397d01193';
const MOOWPAY_BASE = 'https://api.moowpay.web.id';

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('File not found: ' + filePath);
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const types = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript',
      '.css': 'text/css',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.json': 'application/json'
    };
    res.writeHead(200, { 'Content-Type': types[ext] || 'text/plain' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  console.log(req.method, url.pathname);

  // Health check
  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, port: PORT }));
    return;
  }

  // Proxy Moowpay
  if (req.method === 'POST' && url.pathname === '/proxy/moowpay') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(body || '{}');
        const apiPath = parsed.path || '/api/create-qris';
        const apiBody = parsed.body || {};
        console.log('Proxy to:', MOOWPAY_BASE + apiPath, apiBody);

        const response = await fetch(MOOWPAY_BASE + apiPath, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + MOOWPAY_API_KEY
          },
          body: JSON.stringify(apiBody)
        });

        const data = await response.text();
        console.log('Moowpay status:', response.status);
        res.writeHead(response.status, { 'Content-Type': 'application/json' });
        res.end(data);
      } catch (e) {
        console.error('Proxy error:', e);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  // Serve HTML
  if (url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/bloxistry_fixed.html') {
    const candidates = [
      path.join(__dirname, 'index.html'),
      path.join(__dirname, 'bloxistry_fixed.html')
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        serveFile(res, p);
        return;
      }
    }
    res.writeHead(404);
    res.end('HTML file not found');
    return;
  }

  // Other static files
  const filePath = path.join(__dirname, url.pathname);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    serveFile(res, filePath);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found: ' + url.pathname);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Server jalan di port ' + PORT);
});
