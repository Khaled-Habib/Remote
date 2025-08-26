"use strict";
const { WebSocketServer } = require("ws");
const { v4: uuidv4 } = require("uuid");

const PORT = process.env.PORT || 8080;
const wss = new WebSocketServer({ port: PORT });

// Map of clientId -> ws
const clients = new Map();
// Map of workCode -> {agentId, controllerId}
const sessions = new Map();

function send(ws, type, payload = {}) {
  try {
    ws.send(JSON.stringify({ type, ...payload }));
  } catch (error) {
    // ignore
  }
}

wss.on("connection", (ws) => {
  const clientId = uuidv4();
  clients.set(clientId, ws);
  send(ws, "welcome", { clientId });

  ws.on("message", (data) => {
    let msg;
    try {
      msg = JSON.parse(String(data));
    } catch (error) {
      return;
    }

    const { type } = msg || {};

    if (type === "register-agent") {
      const code = Math.random().toString(36).slice(2, 8).toUpperCase();
      sessions.set(code, { agentId: clientId, controllerId: null });
      send(ws, "agent-registered", { code });
      return;
    }

    if (type === "register-controller") {
      const { code } = msg;
      const session = sessions.get(code);
      if (!session) {
        send(ws, "error", { message: "Invalid code" });
        return;
      }
      session.controllerId = clientId;
      sessions.set(code, session);
      const agentWs = clients.get(session.agentId);
      if (agentWs) send(agentWs, "controller-joined", { controllerId: clientId });
      send(ws, "controller-registered", { agentId: session.agentId });
      return;
    }

    if (type === "webrtc-offer" || type === "webrtc-answer" || type === "webrtc-ice") {
      const { to } = msg;
      const dest = clients.get(to);
      if (dest) send(dest, type, { ...msg, from: clientId });
      return;
    }

    if (type === "heartbeat") {
      send(ws, "heartbeat-ack", {});
      return;
    }
  });

  ws.on("close", () => {
    clients.delete(clientId);
    for (const [code, sess] of sessions.entries()) {
      if (sess.agentId === clientId || sess.controllerId === clientId) {
        const otherId = sess.agentId === clientId ? sess.controllerId : sess.agentId;
        const other = otherId ? clients.get(otherId) : null;
        if (other) send(other, "peer-disconnected", {});
        sessions.delete(code);
      }
    }
  });
});

console.log(`Signaling server listening on ${PORT}`);


