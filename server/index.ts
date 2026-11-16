import http from "node:http";
import { WebSocketServer } from "ws";
import { setupWSConnection } from "@y/websocket-server/utils";

// Day 2에서 /assets 라우트 추가 예정. 지금은 404만.
const server = http.createServer((_req, res) => {
  res.writeHead(404).end();
});

const wss = new WebSocketServer({ noServer: true });
wss.on("connection", setupWSConnection);
server.on("upgrade", (req, socket, head) => {
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});
server.listen(1234, () => console.log("ws://localhost:1234"));
