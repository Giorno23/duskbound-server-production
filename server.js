const http = require('http');
const WebSocket = require('ws');

const PORT = process.env.PORT || 8080;

// простой HTTP-ответ для healthcheck Railway
const httpServer = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Duskbound Duel server is running.\n');
});

const wss = new WebSocket.Server({ server: httpServer });

const rooms = {}; // roomCode -> game state object

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }

    if (msg.type === 'get') {
      ws.send(JSON.stringify({ type: 'state', room: msg.room, data: rooms[msg.room] || null }));
    } else if (msg.type === 'set') {
      rooms[msg.room] = msg.data;
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ type: 'state', room: msg.room, data: msg.data }));
        }
      });
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`Duskbound server listening on port ${PORT}`);
});

// периодическая очистка завершённых/старых комнат, чтобы не копились в памяти
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach((code) => {
    const r = rooms[code];
    if (!r._touched) r._touched = now;
  });
}, 60 * 60 * 1000);
