const signalingUrl = process.env.SIGNALING_URL || "ws://localhost:8080";
let ws, clientId, peer, controllerId, dataChannel;

const statusEl = document.getElementById("status");
const codeEl = document.getElementById("code");
document.getElementById("register").onclick = () => ws && ws.send(JSON.stringify({ type: "register-agent" }));

function setStatus(s) { statusEl.textContent = s; }

function connectSignaling() {
  ws = new WebSocket(signalingUrl);
  ws.onopen = () => setStatus("connected to signaling");
  ws.onmessage = async (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === "welcome") clientId = msg.clientId;
    if (msg.type === "agent-registered") { codeEl.textContent = msg.code; setStatus("waiting for controller"); }
    if (msg.type === "controller-joined") { controllerId = msg.controllerId; await startOffer(); }
    if (msg.type === "webrtc-answer") await peer.setRemoteDescription(new RTCSessionDescription(msg.answer));
    if (msg.type === "webrtc-ice" && peer) try { await peer.addIceCandidate(msg.candidate); } catch {}
  };
}

async function startOffer() {
  setStatus("creating offer");
  const rtcConfig = { iceServers: [
    { urls: ["stun:stun.l.google.com:19302", "stun:global.stun.twilio.com:3478"] },
    // { urls: ["turn:YOUR_TURN_URL"], username: "user", credential: "pass" },
  ]};
  peer = new RTCPeerConnection(rtcConfig);
  dataChannel = peer.createDataChannel("control");
  dataChannel.onmessage = (ev) => {
    try {
      const evt = JSON.parse(ev.data);
      window.agentApi?.sendInput(evt);
    } catch {}
  };
  peer.onicecandidate = (e) => {
    if (e.candidate) ws.send(JSON.stringify({ type: "webrtc-ice", to: controllerId, candidate: e.candidate }));
  };
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    for (const track of stream.getTracks()) peer.addTrack(track, stream);
  } catch (e) {
    setStatus("screen share denied: " + e.message);
    return;
  }
  const offer = await peer.createOffer();
  await peer.setLocalDescription(offer);
  ws.send(JSON.stringify({ type: "webrtc-offer", to: controllerId, offer }));
  setStatus("offer sent");
}

connectSignaling();


