const http = require('http');
const fs = require('fs');
const path = require('path');
const statsHandler = require('./api/stats');

const PORT = process.env.PORT || 3000;
const INDEX_PATH = path.join(__dirname, 'index.html');

const server = http.createServer(function (req, res) {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/stats') {
    statsHandler(req, res);
    return;
  }

  if (urlPath === '/' || urlPath === '/index.html') {
    fs.readFile(INDEX_PATH, 'utf8', function (err, html) {
      if (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'text/plain');
        res.end('Failed to load index.html');
        return;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.end(html);
    });
    return;
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/plain');
  res.end('Not found');
});

server.listen(PORT, '0.0.0.0', function () {
  console.log('Nothing Desk Clock running on http://0.0.0.0:' + PORT);
});