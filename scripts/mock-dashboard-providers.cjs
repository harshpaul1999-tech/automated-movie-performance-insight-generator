const http = require('http');
const fs = require('fs');
const path = require('path');

const port = Number(process.env.MOCK_DASHBOARD_PORT || 8090);
const samplePath = path.join(__dirname, '..', 'data', 'sample_dashboard_metrics.csv');
const sampleCsv = fs.readFileSync(samplePath, 'utf8');

const sampleRows = [
  {
    period: '2026-03-01',
    channel: 'Paid Search',
    revenue: 182500,
    ad_spend: 114200,
    refunds: 9500,
    repeat_revenue: 28200,
    orders: 1430,
  },
  {
    period: '2026-03-01',
    channel: 'Email',
    revenue: 124800,
    ad_spend: 11200,
    refunds: 3400,
    repeat_revenue: 54100,
    orders: 1922,
  },
  {
    period: '2026-03-01',
    channel: 'Organic Social',
    revenue: 96800,
    ad_spend: 14800,
    refunds: 2600,
    repeat_revenue: 18400,
    orders: 1180,
  },
];

const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};

const text = (res, status, body, contentType = 'text/plain; charset=utf-8') => {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(body);
};

const collectBody = (req) => new Promise((resolve, reject) => {
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  req.on('error', reject);
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'GET' && url.pathname === '/sample_dashboard_metrics.csv') {
    return text(res, 200, sampleCsv, 'text/csv; charset=utf-8');
  }

  if (req.method === 'POST' && (/^\/powerbi\/executeQueries$/.test(url.pathname) || /^\/powerbi\/v1\.0\/myorg(?:\/groups\/[^/]+)?\/datasets\/[^/]+\/executeQueries$/.test(url.pathname))) {
    await collectBody(req);
    return json(res, 200, {
      results: [
        {
          tables: [
            {
              rows: sampleRows,
            },
          ],
        },
      ],
    });
  }

  if (req.method === 'POST' && url.pathname === '/looker/api/4.0/login') {
    await collectBody(req);
    return json(res, 200, {
      access_token: 'mock-looker-token',
      token_type: 'Bearer',
      expires_in: 3600,
    });
  }

  if (req.method === 'GET' && url.pathname === '/looker/api/4.0/queries/123/run/csv') {
    return text(res, 200, sampleCsv, 'text/csv; charset=utf-8');
  }

  if (req.method === 'POST' && url.pathname === '/looker/api/4.0/queries/run/csv') {
    await collectBody(req);
    return text(res, 200, sampleCsv, 'text/csv; charset=utf-8');
  }

  if (req.method === 'POST' && url.pathname === '/tableau/api/3.28/auth/signin') {
    await collectBody(req);
    return json(res, 200, {
      credentials: {
        token: 'mock-tableau-token',
        site: {
          id: 'site-1',
          contentUrl: 'MarketingTeam',
        },
      },
    });
  }

  if (req.method === 'GET' && url.pathname === '/tableau/api/3.28/sites/site-1/views/view-1/data') {
    if (req.headers['x-tableau-auth'] !== 'mock-tableau-token') {
      return json(res, 401, { error: 'invalid token' });
    }
    return text(res, 200, sampleCsv, 'text/csv; charset=utf-8');
  }

  return json(res, 404, { error: 'not found', path: url.pathname });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`mock dashboard providers listening on http://127.0.0.1:${port}`);
});
