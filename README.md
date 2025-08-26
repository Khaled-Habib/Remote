Remote Control App (Agent + Controller + Signaling)

Prereqs
- Node 18+
- macOS: grant screen recording, accessibility, and microphone permissions to Electron apps.

Architecture
- server: WebSocket signaling server to exchange WebRTC offers/answers/ICE.
- agent (work laptop): Electron app that shares screen/audio and injects input using robotjs.
- controller (personal laptop): Electron app that shows remote video and sends input via DataChannel.

Setup
1) Install deps in each package:
   - cd server && npm i
   - cd ../agent && npm i
   - cd ../controller && npm i

2) Run signaling server:
   - cd server && npm start

3) On work laptop run agent:
   - cd agent && SIGNALING_URL=ws://YOUR_PUBLIC_IP:8080 npm start
   - Click "Register Agent" and note the code.
   - macOS: Approve Screen Recording and Accessibility prompts.

4) On personal laptop run controller:
   - cd controller && SIGNALING_URL=ws://YOUR_PUBLIC_IP:8080 npm start
   - Enter the code from the agent and Connect.

Notes
- NAT traversal: This demo relies on browser defaults for STUN; for reliability, configure public STUN/TURN and add to RTCPeerConnection.
- Security: Use authentication and TLS for production. Codes are single-use and ephemeral here but not cryptographically strong.
- Audio: Display media requests system audio. Microphone from controller is not sent to agent yet.

Input control (mouse/keyboard)
- Currently disabled unless a native injector is installed.
- Option A (recommended): Build and install robotjs
  1. Install Xcode (App Store) and accept license
     - xcode-select -p should work
     - xcodebuild -license (accept)
  2. Ensure system Python is available
     - /usr/bin/python3 --version
  3. Install from agent folder
     - cd agent
     - npm_config_python=/usr/bin/python3 npm i
  4. Grant macOS Accessibility permissions to Electron (System Settings → Privacy & Security → Accessibility)
  5. Restart the Agent app
- Option B: Use a prebuilt automation library
  - If your npm registry allows scoped packages, use @nut-tree/nut-js instead of robotjs.
  - Replace dependency in agent/package.json and wire via preload -> main.

Troubleshooting
- If Agent crashes on start, make sure no "await" remains in non-async handlers in agent/main.js (already fixed).
- If WebRTC fails to connect across networks, set TURN credentials in both renderer.js files (Agent & Controller) inside RTCPeerConnection config.
- If screen doesn’t appear: ensure Agent granted Screen Recording permission and clicked “Register Agent,” then Controller used the correct code.


