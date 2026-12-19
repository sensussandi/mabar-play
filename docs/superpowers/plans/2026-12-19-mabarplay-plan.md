# MabarPlay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build MabarPlay, an AirConsole-style local/party multiplayer web platform where a main screen (laptop/TV) displays the lobby and 3 party games (Sumo Arena, Kuis Kilat, Adu Cepat) while 2–8 friends join on their phones via room code or QR code to play as touch controllers.

**Architecture:** Single Node.js + Express + Socket.IO server hosting authoritative game engines (`RoomManager`, `SumoEngine`, `QuizEngine`, `TapRaceEngine`) and serving a Vite + React + TypeScript SPA with dedicated `/screen` (main display) and `/play` (mobile controller) views. Shared TypeScript types in `shared/` enforce strict contracts across Socket.IO events and game state snapshots.

**Tech Stack:** Node.js 22+, TypeScript, Express, Socket.IO, React 19, Vite, `qrcode`, Web Audio API, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-19-mabarplay-design.md`

## Global Constraints

- **Room codes:** 4 uppercase unambiguous letters from `ABCDEFGHJKLMNPQRSTUVWXYZ` (excluding `I`, `O`, `0`, `1`), unique among active rooms.
- **Player limits:** 2 to 8 players per room; Host can start a game once ≥ 2 players have joined; main screen lobby includes a "Buka Controller (Tab Baru)" button for local testing.
- **Language:** All user-facing copy, labels, errors, and trivia questions in Indonesian.
- **Zero external media dependencies:** Graphics via HTML5 Canvas / SVG and audio via Web Audio API synthesizer.
- **Runtime:** Node.js ≥ 20, works on local Wi-Fi via LAN IP exposed by `/api/server-info`.

## Review Focus

1. **Host disconnect mid-lobby or mid-game:** Next oldest connected player automatically inherits Host; if 0 players remain during a game, active game stops cleanly and room returns to lobby. *(Pinned in Task 2 & Task 6)*
2. **Non-host spoofing host-only actions:** Server ignores `selectGame`, `startGame`, `playAgain`, and `returnToLobby` from non-host sockets without mutating state. *(Pinned in Task 6)*
3. **Malformed join payloads, full rooms, and mid-game joins:** Room codes normalized (`trim().toUpperCase()`), nicknames trimmed and bounded (1–16 chars), rooms with 8 players or active games reject joins with clear Indonesian errors. *(Pinned in Task 2)*
4. **Mid-round player disconnect in any game:** Sumo eliminates the disconnected player and ends the round if ≤ 1 survivor remains; Kuis Kilat advances immediately if all remaining players answered; Adu Cepat finishes cleanly if remaining players cross the line. *(Pinned in Tasks 3, 4, 5)*
5. **Malformed or abusive controller inputs:** NaN/out-of-range joystick vectors are sanitized and clamped to unit length; duplicate or out-of-range quiz answers are ignored; Adu Cepat enforces boost cooldown and tap rate cap. *(Pinned in Tasks 3, 4, 5)*

---

## File Structure

- `package.json`, `tsconfig.json`, `tsconfig.server.json`, `vite.config.ts`, `vitest.config.ts` — Project config & scripts (`dev`, `build`, `start`, `test`).
- `shared/constants.ts` — Room code alphabet, player limits, avatar/color palette, game catalog metadata.
- `shared/types.ts` — Room, Player, GameId, GameEngine state snapshots, Socket.IO client/server event maps.
- `server/roomManager.ts` — Authoritative room lifecycle, player membership, host transfer, session scores.
- `server/games/sumoEngine.ts` — Circular arena physics, knockback collisions, shrinking ring, elimination.
- `server/games/quizData.ts` — Indonesian trivia question bank (20+ fun general/pop/science questions).
- `server/games/quizEngine.ts` — Multi-round trivia state machine, speed scoring, auto-advance.
- `server/games/tapRaceEngine.ts` — Tap race state machine, rate-limited tap + cooldown boost, finish order.
- `server/socketHandler.ts` — Socket.IO event bindings, host auth guards, game loop manager.
- `server/index.ts` — Express app, `/api/server-info` (LAN IP), static serving in production, Socket.IO bootstrap.
- `client/index.html`, `client/src/main.tsx`, `client/src/App.tsx`, `client/src/styles/global.css` — SPA shell, routing (`/`, `/screen`, `/play`), arcade neon dark theme.
- `client/src/lib/socket.ts` — Typed Socket.IO client singleton.
- `client/src/lib/sound.ts` — Web Audio API sound effects synthesizer.
- `client/src/pages/LandingPage.tsx` — Mode chooser (Layar Utama vs Controller HP) + quick room code input.
- `client/src/pages/ScreenPage.tsx`, `client/src/components/ScreenLobby.tsx`, `client/src/components/ScreenPodium.tsx` — Main screen container, QR/code lobby, podium & scoreboard.
- `client/src/components/games/SumoScreen.tsx`, `QuizScreen.tsx`, `TapRaceScreen.tsx` — Main screen renderers for each game.
- `client/src/pages/PlayPage.tsx`, `client/src/components/controller/*` — Mobile join form, lobby host controls, dynamic touch gamepads, results screen.

---

### Task 1: Project Scaffolding & Shared Protocol Types

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.server.json`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`
- Create: `shared/constants.ts`
- Create: `shared/types.ts`
- Test: `shared/__tests__/constants.test.ts`

**Interfaces:**
- Produces:
  - `ROOM_CODE_ALPHABET`, `ROOM_CODE_LENGTH`, `MIN_PLAYERS` (2), `MAX_PLAYERS` (8), `MAX_NAME_LENGTH` (16), `AVATARS`, `PLAYER_COLORS`, `GAME_CATALOG` in `shared/constants.ts`
  - `GameId` (`'sumo' | 'quiz' | 'tap-race'`), `RoomPhase` (`'lobby' | 'playing' | 'results'`), `Player`, `RoomState`, `SumoState`, `QuizState`, `TapRaceState`, `GameState`, `RoundResult`, `ClientToServerEvents`, `ServerToClientEvents` in `shared/types.ts`

- [ ] **Step 1: Create `package.json`, TypeScript, Vite, and Vitest configs**
  Dependencies: `express`, `socket.io`, `socket.io-client`, `react`, `react-dom`, `qrcode`. DevDependencies: `typescript`, `vite`, `@vitejs/plugin-react`, `vitest`, `tsx`, `concurrently`, `@types/express`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/qrcode`.
  Scripts: `dev` (runs server on `:3001` via `tsx watch` + Vite on `:5173` proxying `/api` and `/socket.io`), `build` (Vite build + server tsc), `start` (runs built Express server on `PORT || 3001` serving `dist/client`), `test` (`vitest run`).

- [ ] **Step 2: Install dependencies**
  Run: `npm install`
  Expected: exits 0 with `node_modules/` installed.

- [ ] **Step 3: Write failing test `shared/__tests__/constants.test.ts`**
  Assert `ROOM_CODE_ALPHABET` has no `I`, `O`, `0`, `1`; `MIN_PLAYERS === 2`, `MAX_PLAYERS === 8`, `MAX_NAME_LENGTH === 16`; `GAME_CATALOG` contains `sumo`, `quiz`, and `tap-race` with Indonesian titles and descriptions; `AVATARS.length >= 8` and `PLAYER_COLORS.length >= 8`.

- [ ] **Step 4: Run test to verify it fails**
  Run: `npx vitest run shared/__tests__/constants.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 5: Implement `shared/constants.ts` and `shared/types.ts`**
  Define all constants and full TypeScript interfaces for rooms, players, all 3 game snapshots, round results, and typed Socket.IO events.

- [ ] **Step 6: Run test to verify it passes**
  Run: `npx vitest run shared/__tests__/constants.test.ts`
  Expected: PASS.

- [ ] **Step 7: Commit**
  `git add package.json package-lock.json tsconfig.json tsconfig.server.json vite.config.ts vitest.config.ts shared/ && git commit -m "chore: scaffold project and shared protocol types"`

---

### Task 2: Server RoomManager

**Files:**
- Create: `server/roomManager.ts`
- Test: `server/__tests__/roomManager.test.ts`

**Interfaces:**
- Consumes: `ROOM_CODE_ALPHABET`, `ROOM_CODE_LENGTH`, `MIN_PLAYERS`, `MAX_PLAYERS`, `MAX_NAME_LENGTH`, `PLAYER_COLORS`, `AVATARS` from `shared/constants.ts`; `GameId`, `Player`, `RoomState` from `shared/types.ts`.
- Produces: `RoomManager` class with methods:
  - `createRoom(screenSocketId: string): RoomState`
  - `getRoom(code: string): RoomState | undefined`
  - `getRoomBySocket(socketId: string): { room: RoomState; role: 'screen' | 'player'; player?: Player } | undefined`
  - `joinRoom(code: string, socketId: string, name: string, avatar?: string): { ok: true; room: RoomState; player: Player } | { ok: false; error: string }`
  - `leaveSocket(socketId: string): { room?: RoomState; role?: 'screen' | 'player'; removedPlayer?: Player; roomClosed: boolean }`
  - `selectGame(code: string, socketId: string, gameId: GameId): { ok: true; room: RoomState } | { ok: false; error: string }`
  - `setPhase(code: string, phase: RoomPhase): RoomState | undefined`
  - `addScores(code: string, deltas: Record<string, number>): RoomState | undefined`
  - `isHost(code: string, socketId: string): boolean`

- [ ] **Step 1: Write failing tests in `server/__tests__/roomManager.test.ts`**
  Cover:
  - Creating a room generates a valid 4-char unambiguous code and initializes `phase: 'lobby'`, `selectedGame: 'sumo'`, `players: []`.
  - First player to join becomes Host (`isHost: true`); second player is not Host.
  - Joining normalizes lowercase/padded room code (`" abcd "` -> `"ABCD"`), trims nickname, rejects empty nickname, truncates or rejects > 16 chars (trim and reject > 16 or slice? Reject empty, trim whitespace, slice to 16 chars—pin exact behavior: trim whitespace, reject if empty, slice to 16 chars).
  - Joining a nonexistent room, full room (9th player), or room in `'playing'` phase returns `{ ok: false, error }` with Indonesian message.
  - Review Focus #1: When Host disconnects, the next oldest connected player automatically becomes Host; when screen disconnects, room closes (`roomClosed: true`).
  - `selectGame` succeeds for Host and fails for non-host.
  - `addScores` accumulates session scores per player id.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run server/__tests__/roomManager.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `server/roomManager.ts`**
  In-memory `Map<string, RoomState>` plus reverse socket lookup map for O(1) disconnect handling.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run server/__tests__/roomManager.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add server/roomManager.ts server/__tests__/roomManager.test.ts && git commit -m "feat: implement RoomManager with host transfer and validation"`

---

### Task 3: Sumo Arena Game Engine

**Files:**
- Create: `server/games/sumoEngine.ts`
- Test: `server/__tests__/sumoEngine.test.ts`

**Interfaces:**
- Consumes: `Player`, `SumoState`, `RoundResult` from `shared/types.ts`.
- Produces: `SumoEngine` class:
  - `constructor(players: Player[])`
  - `setInput(playerId: string, dx: number, dy: number): void`
  - `removePlayer(playerId: string): void`
  - `tick(dtSeconds: number): { state: SumoState; finished: boolean; result?: RoundResult; events: string[] }`
  - `getState(): SumoState`

- [ ] **Step 1: Write failing tests in `server/__tests__/sumoEngine.test.ts`**
  Cover:
  - Players spawn evenly spaced on a circle inside the arena (`arenaRadius = 260`, `playerRadius = 24`).
  - Review Focus #5: Joystick input with `NaN`, `Infinity`, or magnitude > 1 (e.g. `dx: 10, dy: 10`) is sanitized to 0 or clamped to unit vector length ≤ 1.
  - Applying directional input accelerates player smoothly; elastic collision between two overlapping players transfers knockback impulse and emits `'bump'` event.
  - Arena radius shrinks gradually after initial grace period (`minRadius = 90`); a player whose center distance from origin exceeds `arenaRadius` is marked `alive: false` and emits `'fall'`.
  - Round finishes when ≤ 1 alive player remains, awarding points (e.g., 100 for 1st, 60 for 2nd, 30 for others) and returning `RoundResult`.
  - Review Focus #4: `removePlayer(playerId)` marks the disconnected player dead and immediately finishes the round on next tick if ≤ 1 survivor remains.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run server/__tests__/sumoEngine.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `server/games/sumoEngine.ts`**
  Fixed-step 2D circle physics with acceleration, damping, elastic knockback boost (`1.65x` impulse for fun bumper feel), shrinking ring, and elimination order tracking.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run server/__tests__/sumoEngine.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add server/games/sumoEngine.ts server/__tests__/sumoEngine.test.ts && git commit -m "feat: implement Sumo Arena physics game engine"`

---

### Task 4: Kuis Kilat (Trivia Party) Game Engine

**Files:**
- Create: `server/games/quizData.ts`
- Create: `server/games/quizEngine.ts`
- Test: `server/__tests__/quizEngine.test.ts`

**Interfaces:**
- Consumes: `Player`, `QuizState`, `RoundResult` from `shared/types.ts`.
- Produces:
  - `QUIZ_QUESTIONS` in `server/games/quizData.ts` (at least 20 Indonesian trivia questions with `id`, `question`, `options: [string, string, string, string]`, `correctIndex: 0 | 1 | 2 | 3`, `category`)
  - `QuizEngine` class:
    - `constructor(players: Player[], options?: { totalRounds?: number; questionDuration?: number; revealDuration?: number; questions?: QuizQuestion[] })`
    - `submitAnswer(playerId: string, optionIndex: number): boolean`
    - `removePlayer(playerId: string): void`
    - `tick(dtSeconds: number): { state: QuizState; finished: boolean; result?: RoundResult; events: string[] }`
    - `getState(): QuizState`

- [ ] **Step 1: Write failing tests in `server/__tests__/quizEngine.test.ts`**
  Cover:
  - Starts in `'question'` subphase on round 1 of 5, hiding `correctIndex` while `'question'` is active and revealing it during `'reveal'`.
  - Faster correct answer earns more points than slower correct answer (`50 + Math.round(50 * remainingRatio)`), wrong answer earns `0`.
  - Review Focus #5: Duplicate answers from the same player in the same question and out-of-range indices (`-1`, `4`, `NaN`) are rejected (`return false`) and do not overwrite the first answer.
  - When all active players have answered, subphase transitions immediately to `'reveal'` (emitting `'reveal'`), then after `revealDuration` advances to next question or finishes after final round with `RoundResult`.
  - Review Focus #4: When the last unanswered player disconnects (`removePlayer`), the question immediately transitions to `'reveal'` on next tick instead of stalling until timeout.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run server/__tests__/quizEngine.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `server/games/quizData.ts` and `server/games/quizEngine.ts`**
  Include 24 fun, varied Indonesian trivia questions (pengetahuan umum, sains, geografi, teknologi, budaya pop) and shuffled selection without repeats per match.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run server/__tests__/quizEngine.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add server/games/quizData.ts server/games/quizEngine.ts server/__tests__/quizEngine.test.ts && git commit -m "feat: implement Kuis Kilat trivia game engine"`

---

### Task 5: Adu Cepat (Tap Race) Game Engine

**Files:**
- Create: `server/games/tapRaceEngine.ts`
- Test: `server/__tests__/tapRaceEngine.test.ts`

**Interfaces:**
- Consumes: `Player`, `TapRaceState`, `RoundResult` from `shared/types.ts`.
- Produces: `TapRaceEngine` class:
  - `constructor(players: Player[], options?: { maxDuration?: number })`
  - `tap(playerId: string, nowMs?: number): boolean`
  - `boost(playerId: string, nowMs?: number): boolean`
  - `removePlayer(playerId: string): void`
  - `tick(dtSeconds: number, nowMs?: number): { state: TapRaceState; finished: boolean; result?: RoundResult; events: string[] }`
  - `getState(): TapRaceState`

- [ ] **Step 1: Write failing tests in `server/__tests__/tapRaceEngine.test.ts`**
  Cover:
  - Tapping advances player `progress` (0 to 100) and increments `taps`.
  - Review Focus #5: Rapid taps faster than `MIN_TAP_INTERVAL_MS` (50ms) are throttled (`return false`); `boost` adds `+10` progress and triggers a 4-second cooldown during which subsequent `boost` calls return `false`.
  - Reaching `progress >= 100` records finish rank & finish time; round ends once all active players finish OR `3` seconds after the first player finishes OR `maxDuration` (30s) expires.
  - Review Focus #4: Removing a disconnected player allows the race to finish immediately if all remaining connected players have finished.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run server/__tests__/tapRaceEngine.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `server/games/tapRaceEngine.ts`**
  Clean, deterministic clock-injectable (`nowMs`) engine so tests run instantaneously without real sleeps.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run server/__tests__/tapRaceEngine.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add server/games/tapRaceEngine.ts server/__tests__/tapRaceEngine.test.ts && git commit -m "feat: implement Adu Cepat tap race game engine"`

---

### Task 6: Express + Socket.IO Server & Integration Tests

**Files:**
- Create: `server/socketHandler.ts`
- Create: `server/index.ts`
- Test: `server/__tests__/socket.integration.test.ts`

**Interfaces:**
- Consumes: `RoomManager`, `SumoEngine`, `QuizEngine`, `TapRaceEngine`, shared types.
- Produces:
  - `createAppServer(): { app, httpServer, io, roomManager, stopAllLoops }` in `server/index.ts`
  - `GET /api/server-info` returning `{ lanUrl: string | null, port: number }`
  - Socket.IO events: `screen:createRoom`, `player:joinRoom`, `host:selectGame`, `host:startGame`, `host:playAgain`, `host:returnToLobby`, `controller:sumoInput`, `controller:quizAnswer`, `controller:tap`, `controller:boost` -> server broadcasts `room:update`, `game:state`, `game:sfx`, `game:results`, `room:closed`.

- [ ] **Step 1: Write failing integration tests in `server/__tests__/socket.integration.test.ts`**
  Spin up `createAppServer()` on an ephemeral port (`0`) and connect real `socket.io-client` instances (1 screen + 2 players):
  - Screen creates room -> players join -> `room:update` received by screen and both players; player 1 is Host.
  - Review Focus #2: Player 2 (non-host) emitting `host:selectGame` or `host:startGame` is ignored.
  - Host selects `'tap-race'` and starts game -> `game:state` snapshots stream -> players tap -> game finishes and broadcasts `game:results` with updated session scores.
  - Host emits `host:returnToLobby` -> room returns to `'lobby'` phase.
  - Review Focus #1: Host disconnects -> Player 2 receives `room:update` with `isHost: true`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run server/__tests__/socket.integration.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `server/socketHandler.ts` and `server/index.ts`**
  Run active game loops at 30 Hz for Sumo and 10 Hz for Quiz / Tap Race, clearing intervals cleanly on game end or room close. Detect local non-internal IPv4 address via Node `os.networkInterfaces()` for `/api/server-info`. Only call `httpServer.listen` when executed as main entry point.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run server/__tests__/socket.integration.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add server/socketHandler.ts server/index.ts server/__tests__/socket.integration.test.ts && git commit -m "feat: add Express + Socket.IO realtime server and integration tests"`

---

### Task 7: Client Core, Landing Page, Main Screen Lobby & Web Audio SFX

**Files:**
- Create: `client/index.html`
- Create: `client/src/main.tsx`
- Create: `client/src/App.tsx`
- Create: `client/src/styles/global.css`
- Create: `client/src/lib/socket.ts`
- Create: `client/src/lib/sound.ts`
- Create: `client/src/pages/LandingPage.tsx`
- Create: `client/src/pages/ScreenPage.tsx`
- Create: `client/src/components/ScreenLobby.tsx`
- Create: `client/src/components/ScreenPodium.tsx`

**Interfaces:**
- Consumes: Shared types/constants, Socket.IO server events, `/api/server-info`.
- Produces:
  - SPA routing for `/`, `/screen`, `/play` (using lightweight History API / `window.location.pathname` so zero extra router deps needed).
  - `playSfx(type: 'join' | 'start' | 'bump' | 'fall' | 'tap' | 'boost' | 'correct' | 'wrong' | 'win')` in `client/src/lib/sound.ts`.
  - `ScreenLobby` displaying giant 4-letter room code, scannable QR code (pointing to `<lanUrl or origin>/play?room=<CODE>`), connected player cards with Host badge & avatars, interactive game catalog highlight, "Buka Controller (Tab Baru)" button for quick local testing, and sound toggle.
  - `ScreenPodium` displaying round winners, points earned, cumulative session leaderboard, and waiting hint for Host to play again or return to lobby.

- [ ] **Step 1: Create `client/index.html`, `client/src/styles/global.css`, `client/src/lib/socket.ts`, and `client/src/lib/sound.ts`**
  Design an energetic, high-contrast arcade party theme (deep midnight navy `#0b0f1f` background, electric cyan/magenta/amber accents, crisp typography, responsive TV-friendly sizing for `/screen` and thumb-friendly touch layout for `/play`).

- [ ] **Step 2: Create `LandingPage.tsx`, `ScreenLobby.tsx`, `ScreenPodium.tsx`, `ScreenPage.tsx`, and `App.tsx`**
  Wire `ScreenPage` to emit `screen:createRoom`, fetch `/api/server-info` for QR URL generation via `qrcode.toDataURL`, and render `ScreenLobby`, active game view (placeholder stubs replaced in Task 8), or `ScreenPodium`.

- [ ] **Step 3: Verify TypeScript and Vite build**
  Run: `npx tsc --noEmit && npm run build`
  Expected: exits 0 with no TypeScript or bundle errors.

- [ ] **Step 4: Commit**
  `git add client/ && git commit -m "feat: add landing page, main screen lobby, podium, and Web Audio SFX"`

---

### Task 8: Main Screen Game Renderers (Sumo Canvas, Kuis Kilat, Adu Cepat)

**Files:**
- Create: `client/src/components/games/SumoScreen.tsx`
- Create: `client/src/components/games/QuizScreen.tsx`
- Create: `client/src/components/games/TapRaceScreen.tsx`
- Modify: `client/src/pages/ScreenPage.tsx`

**Interfaces:**
- Consumes: `SumoState`, `QuizState`, `TapRaceState`, `Player[]` from `ScreenPage.tsx`.
- Produces: Three rich, animated main-screen game views:
  - `SumoScreen`: HTML5 Canvas rendering the glowing circular ring (with danger edge animation as it shrinks), player avatars with color rings, velocity trails, nameplates, alive counter, and elimination feed.
  - `QuizScreen`: Large readable trivia card, animated countdown bar, round progress (`Soal 1 / 5`), 4 color-coded answer tiles (Merah A, Biru B, Kuning C, Hijau D) showing answer reveal highlight and who answered.
  - `TapRaceScreen`: Horizontal neon race tracks with checkered finish line, animated player lanes showing avatar + boost flame effect + live ranking & timer.

- [ ] **Step 1: Implement `SumoScreen.tsx`, `QuizScreen.tsx`, and `TapRaceScreen.tsx`**
- [ ] **Step 2: Wire all three renderers into `ScreenPage.tsx`**
- [ ] **Step 3: Verify TypeScript and Vite build**
  Run: `npx tsc --noEmit && npm run build`
  Expected: exits 0.

- [ ] **Step 4: Commit**
  `git add client/src/components/games/ client/src/pages/ScreenPage.tsx && git commit -m "feat: add main screen renderers for Sumo Arena, Kuis Kilat, and Adu Cepat"`

---

### Task 9: Mobile Controller UI & Dynamic Gamepads + End-to-End Verification

**Files:**
- Create: `client/src/pages/PlayPage.tsx`
- Create: `client/src/components/controller/JoinForm.tsx`
- Create: `client/src/components/controller/LobbyController.tsx`
- Create: `client/src/components/controller/SumoController.tsx`
- Create: `client/src/components/controller/QuizController.tsx`
- Create: `client/src/components/controller/TapRaceController.tsx`
- Create: `client/src/components/controller/ResultsController.tsx`
- Modify: `client/src/App.tsx`

**Interfaces:**
- Consumes: `socket` from `client/src/lib/socket.ts`, shared types & constants.
- Produces: Complete mobile-first controller experience:
  - `JoinForm`: Prefills room code from `?room=XXXX`, uppercase auto-format, nickname input (max 16 chars), 8-avatar selector, Indonesian error banner.
  - `LobbyController`: Shows player's own badge + Host status; if Host, displays clickable game catalog cards and a big **"Mulai Game!"** button (disabled with hint when < 2 players); if non-host, displays "Menunggu Host memilih game...".
  - `SumoController`: Full-area responsive touch/pointer virtual joystick (`touch-action: none`) sending normalized `{ dx, dy }` at ~30 Hz, plus alive/eliminated status indicator.
  - `QuizController`: 2x2 large color-coded buttons (A/B/C/D) matching the main screen, locked state after answering, feedback banner on reveal.
  - `TapRaceController`: Giant thumb-friendly **"TAP CEPAT!"** button + **"⚡ BOOST"** button with live cooldown progress ring, plus current rank/progress bar.
  - `ResultsController`: Shows player's round rank & total score; Host gets **"Main Lagi"** and **"Ganti Game (Lobi)"** buttons.

- [ ] **Step 1: Implement `JoinForm.tsx`, `LobbyController.tsx`, `SumoController.tsx`, `QuizController.tsx`, `TapRaceController.tsx`, `ResultsController.tsx`, and `PlayPage.tsx`**
- [ ] **Step 2: Wire `PlayPage` into `App.tsx` for `/play`**
- [ ] **Step 3: Run full test suite and production build**
  Run: `npm test && npm run build`
  Expected: All unit & integration tests PASS and production bundle builds cleanly.
- [ ] **Step 4: Commit**
  `git add client/ && git commit -m "feat: implement mobile controller UI and dynamic gamepads"`
