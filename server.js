const http = require('http');
const fs = require('fs');
const path = require('path');
const statsHandler = require('./api/stats');

const PORT = process.env.PORT || 3000;

function sendFile(res, filePath, contentType) {
  fs.readFile(filePath, function (err, data) {
    if (err) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Not found: ' + path.basename(filePath));
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-cache');
    res.end(data);
  });
}

async function requestHandler(req, res) {
  try {
    const cleanUrl = (req.url || '/').split('?')[0];

    if (cleanUrl === '/api/stats') {
      await statsHandler(req, res);
      return;
    }

    if (cleanUrl === '/client.js') {
      sendFile(
        res,
        path.join(__dirname, 'public', 'client.js'),
        'application/javascript; charset=utf-8'
      );
      return;
    }

    sendFile(
      res,
      path.join(__dirname, 'index.html'),
      'text/html; charset=utf-8'
    );
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: err && err.message ? err.message : 'Server error' }));
  }
}

if (require.main === module) {
  http.createServer(requestHandler).listen(PORT, function () {
    console.log('Nothing Desk Console running on port ' + PORT);
  });
}

module.exports = requestHandler;
