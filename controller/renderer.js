const signalingUrl = process.env.SIGNALING_URL || "ws://localhost:8080";
let ws, clientId, peer, agentId, dataChannel;
const statusEl = document.getElementById("status");
const videoEl = document.getElementById("remote");

function setStatus(s) { statusEl.textContent = s; }

function connectSignaling() {
  ws = new WebSocket(signalingUrl);
  ws.onopen = () => setStatus("connected to signaling");
  ws.onmessage = async (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === "welcome") clientId = msg.clientId;
    if (msg.type === "controller-registered") { agentId = msg.agentId; setStatus("waiting for offer"); }
    if (msg.type === "webrtc-offer") await handleOffer(msg);
    if (msg.type === "webrtc-ice" && peer) try { await peer.addIceCandidate(msg.candidate); } catch {}
  };
}

async function handleOffer(msg) {
  setStatus("received offer");
  const rtcConfig = { iceServers: [
    { urls: ["stun:stun.l.google.com:19302", "stun:global.stun.twilio.com:3478"] },
    // { urls: ["turn:YOUR_TURN_URL"], username: "user", credential: "pass" },
  ]};
  peer = new RTCPeerConnection(rtcConfig);
  peer.onicecandidate = (e) => {
    if (e.candidate) ws.send(JSON.stringify({ type: "webrtc-ice", to: msg.from || agentId, candidate: e.candidate }));
  };
  peer.ontrack = (e) => {
    videoEl.srcObject = e.streams[0];
  };
  peer.ondatachannel = (e) => {
    dataChannel = e.channel;
  };
  await peer.setRemoteDescription(new RTCSessionDescription(msg.offer));
  const answer = await peer.createAnswer();
  await peer.setLocalDescription(answer);
  ws.send(JSON.stringify({ type: "webrtc-answer", to: msg.from || agentId, answer }));
  setStatus("answer sent");
}

document.getElementById("connect").onclick = () => {
  const code = document.getElementById("code").value.trim().toUpperCase();
  ws.send(JSON.stringify({ type: "register-controller", code }));
};

// Send basic mouse and keyboard events to agent via data channel
videoEl.addEventListener("mousemove", (e) => sendControl({ type: "mousemove", x: e.offsetX, y: e.offsetY }));
videoEl.addEventListener("click", (e) => sendControl({ type: "mouseclick", button: e.button === 2 ? "right" : "left" }));
window.addEventListener("keydown", (e) => {
  const modifiers = [e.ctrlKey && "control", e.metaKey && "command", e.shiftKey && "shift", e.altKey && "option"].filter(Boolean);
  sendControl({ type: "keydown", key: e.key, modifiers });
});
window.addEventListener("keyup", (e) => {
  const modifiers = [e.ctrlKey && "control", e.metaKey && "command", e.shiftKey && "shift", e.altKey && "option"].filter(Boolean);
  sendControl({ type: "keyup", key: e.key, modifiers });
});

function sendControl(evt) {
  try { dataChannel && dataChannel.readyState === "open" && dataChannel.send(JSON.stringify(evt)); } catch {}
}

connectSignaling();


