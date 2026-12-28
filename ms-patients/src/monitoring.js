const http = require('http');
const client = require('prom-client');

client.collectDefaultMetrics();
const grpcRequests = new client.Counter({
  name: 'grpc_requests_total',
  help: 'Nombre de requetes gRPC',
  labelNames: ['method']
});

let ready = false;
const setReady = () => { ready = true; };

// Compte chaque appel gRPC
const countCalls = (handlers) => {
  const counted = {};
  for (const [name, handler] of Object.entries(handlers)) {
    counted[name] = (call, callback) => {
      grpcRequests.inc({ method: name });
      return handler(call, callback);
    };
  }
  return counted;
};

// Petit serveur HTTP pour la surveillance
const startMonitoring = () => {
  http.createServer(async (req, res) => {
    if (req.url === '/health') {
      res.writeHead(ready ? 200 : 503, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ status: ready ? 'ok' : 'starting' }));
    }
    if (req.url === '/metrics') {
      res.writeHead(200, { 'Content-Type': client.register.contentType });
      return res.end(await client.register.metrics());
    }
    res.writeHead(404);
    res.end();
  }).listen(9100, () => console.log(' Monitoring sur le port 9100'));
};

module.exports = { startMonitoring, countCalls, setReady };