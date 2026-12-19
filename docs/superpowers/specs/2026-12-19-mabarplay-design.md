# MabarPlay — AirConsole-Style Party Game Platform Design

**Date:** 2026-12-19
**Status:** Approved

## Intent & Why

Build a local/party multiplayer web platform inspired by AirConsole ("MabarPlay") where a shared main screen (laptop/TV) displays the game arena and 2–8 friends join using their smartphones as touch controllers via a 4-character room code or QR code. Designed for hanging out together in one room or playing over screen-share, with zero app installs and instant game switching.

## Goals

- **Main Screen + Smartphone Controller model:** Dedicated `/screen` view (big screen) and `/play` view (mobile controller), plus a landing page `/` to choose either mode or enter a room code directly.
- **Frictionless joining:** Main screen creates a room with a 4-letter room code and a scannable QR code (using LAN IP when running locally so phones on the same Wi-Fi connect directly). Players enter a nickname and pick an avatar/color.
- **Host control from phone:** The first player to join becomes the Host and can select games from the catalog, start rounds, restart, or return to the lobby directly from their phone controller.
- **3 built-in party games (2–8 players):**
  1. **Sumo Arena:** Circular arena on the main screen; players steer with a touch joystick on their phone to knock others out of the ring; last player standing wins the round.
  2. **Kuis Kilat (Trivia Party):** Questions and countdown appear on the main screen; 4 color-coded answer buttons (A/B/C/D) appear on phones; faster correct answers earn more points across multiple rounds.
  3. **Adu Cepat (Tap Race):** Horizontal race track on the main screen; players tap rapidly and use a cooldown-based Boost button on their phone to reach the finish line first.
- **Scoreboard & rapid flow:** Cumulative session scores, round podium on the main screen, synthesized Web Audio sound effects on the main screen, and instant game switching without recreating the room.

## Non-Goals

- User accounts, authentication, or persistent database storage.
- Public matchmaking across random strangers on the internet.
- Third-party game SDK / external iframe game hosting (games are built directly into the platform).

## Anti-Goals

- Requiring players to walk over to the laptop/TV to pick games or click "Play Again".
- Requiring phones to install an app or manually type long URLs.
- Crashing or soft-locking a room when a player disconnects mid-game or the Host leaves.

## Constraints

- **Room codes:** 4 uppercase unambiguous letters (excluding `I`, `O`, `0`, `1`), unique among active rooms.
- **Player limits:** 2 to 8 players per room. Host can start a game once at least 2 players have joined; the main screen lobby also includes a "Buka Controller (Tab Baru)" button so a single user can easily test multiplayer locally in multiple browser tabs.
- **Language:** Indonesian UI copy throughout.
- **Zero external audio/image asset dependencies:** Use SVG/Canvas graphics and Web Audio API synthesized SFX so the app works completely offline on a local Wi-Fi network.
- **Runtime:** Node.js ≥ 20, modern desktop & mobile browsers.

## Approaches Considered

1. **Monolithic Node.js + Express + Socket.IO server serving a Vite + React + TypeScript SPA (Selected)**
   - *Pros:* Single command to run (`npm run dev` / `npm start`), Socket.IO handles rooms, WebSocket fallback, and mobile reconnects cleanly, shared TypeScript types between server and client, easy LAN hosting for phones on Wi-Fi.
   - *Trade-offs:* In-memory room state (rooms reset on server restart), which is fine since persistence is a non-goal.
2. **Peer-to-Peer WebRTC (PeerJS) static site**
   - *Pros:* No backend server needed.
   - *Trade-offs:* Unreliable across mobile NATs/Wi-Fi isolation, needs a signaling server anyway, harder to keep authoritative game physics in sync.
3. **Firebase Realtime Database / Firestore**
   - *Pros:* No custom server hosting.
   - *Trade-offs:* Requires cloud project setup and internet access, higher latency for real-time Sumo joystick movement (20–30 Hz), overkill for local party play.

**Decision:** Approach 1 (Node.js + Express + Socket.IO + Vite React TypeScript). Authoritative game loops run on the server at a fixed tick rate and broadcast snapshots to the main screen and compact controller state to phones.

## Architecture & Decisions Left to Builder

- **Server (`server/`):** Express HTTP server + Socket.IO server. Manages `RoomManager` (room creation, join/leave, host reassignment, avatar/color assignment, session scores) and pluggable game engines (`SumoEngine`, `QuizEngine`, `TapRaceEngine`) running authoritative state machines and tick loops.
- **Shared (`shared/`):** TypeScript types for rooms, players, games, Socket.IO client/server events, and snapshots.
- **Client (`client/`):** Vite + React + TypeScript SPA with three routes/views:
  - `/` Landing page (Pilih: Layar Utama atau Gabung sebagai Controller)
  - `/screen` Main Screen (Lobby with QR code + room code + player cards + game catalog; active game renderers for Sumo Canvas, Kuis Kilat UI, Tap Race track; Podium/Scoreboard overlay; Web Audio SFX toggle)
  - `/play` Mobile Controller (Join form with room code prefill from `?room=XXXX`, nickname, avatar picker; Lobby controller with Host game selector + Start button; dynamic gamepads: virtual D-pad/joystick for Sumo, 4 color buttons for Kuis Kilat, Tap + Boost buttons for Tap Race; results view with Play Again / Back to Lobby for Host).
- **Testing:** Vitest unit tests for `RoomManager` and all 3 game engines, plus Socket.IO end-to-end room/game flow tests.
