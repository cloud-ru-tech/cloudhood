import { createServer } from 'node:http';

const host = '127.0.0.1';
const port = 18746;
const url = `http://${host}:${port}/check/`;
const header = 'cp-front-header';
const expected = 'FF-0000';

// Report only the test marker. Never echo arbitrary values, cookies or other headers.
const server = createServer((req, res) => {
  if (req.headers.host !== `${host}:${port}` || req.method !== 'GET') {
    res.writeHead(400).end();
    return;
  }
  const value = req.headers[header];
  const status = value === expected ? expected : value === undefined ? 'absent' : 'different value';
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (req.url === '/check/') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!doctype html><html lang="en"><title>Cloudhood network check</title>
      <style>body{font:18px system-ui;max-width:680px;margin:8vh auto;padding:24px;color-scheme:light dark}
      code,pre{font:16px ui-monospace,monospace}pre{padding:18px;border:1px solid #888;border-radius:8px;line-height:2}</style>
      <h1>Cloudhood network check</h1>
      <p>In a new test profile set the URL filter to <code>${url}*</code> and add <code>${header}: ${expected}</code>. Allow access to this site and reload.</p>
      <pre id="results">Document    ${status}</pre>
      <p>Expect FF-0000 for the document, script, fetch and XHR. Outside the filter the header should be absent. Pause Cloudhood and reload to check that all five are absent.</p>
      <button onclick="location.reload()">Check again</button>
      <script>
        function show(label, result) {
          document.getElementById('results').textContent += '\\n' + label.padEnd(12) + result;
        }
      </script>
      <script src="/check/script.js"></script>
      <script>
        fetch('/check/fetch').then(r=>r.text()).then(t=>show('Fetch',t));
        const xhr = new XMLHttpRequest();
        xhr.onload = () => show('XHR', xhr.responseText);
        xhr.open('GET', '/check/xhr');
        xhr.send();
        fetch('/outside').then(r=>r.text()).then(t=>show('Outside',t));
      </script></html>`);
  } else if (req.url === '/check/script.js') {
    res.setHeader('Content-Type', 'application/javascript');
    res.end(`show("Script", "${status}")`);
  } else if (['/check/fetch', '/check/xhr', '/outside'].includes(req.url)) {
    res.setHeader('Content-Type', 'text/plain');
    res.end(status);
  } else {
    res.writeHead(404).end();
  }
});

server.listen(port, host, () => {
  console.log(`Open ${url} in Safari Technology Preview. Press Ctrl+C to stop.`);
});
