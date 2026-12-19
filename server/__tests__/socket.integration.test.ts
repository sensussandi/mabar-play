import type { AddressInfo } from 'node:net';
import { io as createClient, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type {
  ClientToServerEvents,
  GameState,
  RoomState,
  RoundResult,
  ServerToClientEvents,
} from '../../shared/types';
import { createAppServer } from '../index';

type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

function waitForEvent<T>(
  socket: TestSocket,
  event: keyof ServerToClientEvents,
  predicate?: (payload: T) => boolean,
  timeoutMs = 5000,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler as never);
      reject(new Error(`Timeout waiting for event "${String(event)}"`));
    }, timeoutMs);

    const handler = (payload: T) => {
      if (!predicate || predicate(payload)) {
        clearTimeout(timer);
        socket.off(event, handler as never);
        resolve(payload);
      }
    };

    socket.on(event, handler as never);
  });
}

describe('Socket.IO & Express integration', () => {
  let serverUrl = '';
  let closeServer: () => Promise<void>;
  const openSockets: TestSocket[] = [];

  function connectSocket(): Promise<TestSocket> {
    return new Promise((resolve, reject) => {
      const sock: TestSocket = createClient(serverUrl, {
        transports: ['websocket'],
        forceNew: true,
      });
      openSockets.push(sock);
      sock.once('connect', () => resolve(sock));
      sock.once('connect_error', reject);
    });
  }

  beforeEach(async () => {
    const appServer = createAppServer();
    await new Promise<void>((resolve) => {
      appServer.httpServer.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = appServer.httpServer.address() as AddressInfo;
    serverUrl = `http://127.0.0.1:${addr.port}`;
    closeServer = async () => {
      appServer.stopAllLoops();
      await new Promise<void>((resolve) => appServer.io.close(() => resolve()));
    };
  });

  afterEach(async () => {
    while (openSockets.length > 0) {
      const s = openSockets.pop();
      s?.disconnect();
    }
    await closeServer();
  });

  it('serves /api/server-info with port and lanUrl', async () => {
    const res = await fetch(`${serverUrl}/api/server-info`);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { lanUrl: string | null; port: number };
    expect(typeof data.port).toBe('number');
    expect(data.port).toBeGreaterThan(0);
    expect(data.lanUrl === null || data.lanUrl.startsWith('http://')).toBe(true);
  });

  it('runs full room lifecycle: create, join, non-host guard, tap-race round, results, return to lobby, and host transfer', async () => {
    const screen = await connectSocket();
    const p1 = await connectSocket();
    const p2 = await connectSocket();

    // 1. Screen creates room
    const created = await new Promise<{ ok: true; room: RoomState }>((resolve) => {
      screen.emit('screen:createRoom', (res) => resolve(res));
    });
    expect(created.ok).toBe(true);
    const code = created.room.code;
    expect(code).toHaveLength(4);

    // 2. Two players join; p1 becomes Host
    const join1 = await new Promise<any>((resolve) => {
      p1.emit('player:joinRoom', { code, name: 'Budi', avatar: '🦊' }, resolve);
    });
    expect(join1.ok).toBe(true);
    expect(join1.player.isHost).toBe(true);

    const screenUpdateAfterP2 = waitForEvent<RoomState>(
      screen,
      'room:update',
      (r) => r.players.length === 2,
    );
    const join2 = await new Promise<any>((resolve) => {
      p2.emit('player:joinRoom', { code, name: 'Siti', avatar: '🐼' }, resolve);
    });
    expect(join2.ok).toBe(true);
    expect(join2.player.isHost).toBe(false);

    const roomWithTwo = await screenUpdateAfterP2;
    expect(roomWithTwo.players).toHaveLength(2);
    expect(roomWithTwo.players[0].isHost).toBe(true);
    expect(roomWithTwo.players[1].isHost).toBe(false);

    // 3. Non-host spoofing host actions is ignored
    p2.emit('host:selectGame', { gameId: 'quiz' });
    p2.emit('host:startGame');
    await new Promise((r) => setTimeout(r, 100));

    // Host selects tap-race -> confirms game was not changed or started by p2
    const afterSelect = waitForEvent<RoomState>(
      screen,
      'room:update',
      (r) => r.selectedGame === 'tap-race' && r.phase === 'lobby',
    );
    p1.emit('host:selectGame', { gameId: 'tap-race' });
    const selectedRoom = await afterSelect;
    expect(selectedRoom.selectedGame).toBe('tap-race');
    expect(selectedRoom.phase).toBe('lobby');

    // 4. Host starts tap-race game -> game:state streams
    const firstStatePromise = waitForEvent<GameState>(
      screen,
      'game:state',
      (s) => s.gameId === 'tap-race',
    );
    p1.emit('host:startGame');
    const firstState = await firstStatePromise;
    expect(firstState.gameId).toBe('tap-race');

    // 5. Both players tap + boost until race finishes -> game:results & updated session scores
    const resultsPromise = waitForEvent<RoundResult>(screen, 'game:results', undefined, 8000);
    const resultsRoomPromise = waitForEvent<RoomState>(
      screen,
      'room:update',
      (r) => r.phase === 'results',
      8000,
    );

    // Boost + tap rapidly with >50ms spacing for both players to cross 100 quickly
    p1.emit('controller:boost');
    p2.emit('controller:boost');
    for (let i = 0; i < 40; i++) {
      p1.emit('controller:tap');
      p2.emit('controller:tap');
      await new Promise((r) => setTimeout(r, 55));
    }

    const results = await resultsPromise;
    expect(results.gameId).toBe('tap-race');
    expect(results.standings).toHaveLength(2);
    expect(results.standings[0].pointsEarned).toBe(100);

    const resultsRoom = await resultsRoomPromise;
    expect(resultsRoom.phase).toBe('results');
    const p1Score = resultsRoom.players.find((p) => p.name === 'Budi')?.score ?? 0;
    const p2Score = resultsRoom.players.find((p) => p.name === 'Siti')?.score ?? 0;
    expect(p1Score + p2Score).toBe(170);

    // Non-host returnToLobby is ignored
    p2.emit('host:returnToLobby');
    await new Promise((r) => setTimeout(r, 80));

    // 6. Host returns room to lobby
    const backToLobbyPromise = waitForEvent<RoomState>(
      screen,
      'room:update',
      (r) => r.phase === 'lobby',
    );
    p1.emit('host:returnToLobby');
    const lobbyRoom = await backToLobbyPromise;
    expect(lobbyRoom.phase).toBe('lobby');

    // 7. Host disconnects -> p2 inherits Host
    const hostTransferPromise = waitForEvent<RoomState>(
      p2,
      'room:update',
      (r) => r.players.length === 1 && r.players[0].isHost === true,
    );
    p1.disconnect();
    const afterHostLeft = await hostTransferPromise;
    expect(afterHostLeft.players[0].name).toBe('Siti');
    expect(afterHostLeft.players[0].isHost).toBe(true);
  });

  it('stops active game cleanly and returns room to lobby when all players disconnect mid-game', async () => {
    const screen = await connectSocket();
    const p1 = await connectSocket();
    const p2 = await connectSocket();

    const created = await new Promise<{ ok: true; room: RoomState }>((resolve) => {
      screen.emit('screen:createRoom', (res) => resolve(res));
    });
    const code = created.room.code;

    await new Promise<any>((resolve) => {
      p1.emit('player:joinRoom', { code, name: 'A' }, resolve);
    });
    await new Promise<any>((resolve) => {
      p2.emit('player:joinRoom', { code, name: 'B' }, resolve);
    });

    const playingPromise = waitForEvent<RoomState>(
      screen,
      'room:update',
      (r) => r.phase === 'playing',
    );
    p1.emit('host:startGame');
    await playingPromise;

    const resetLobbyPromise = waitForEvent<RoomState>(
      screen,
      'room:update',
      (r) => r.phase === 'lobby' && r.players.length === 0,
    );
    p1.disconnect();
    p2.disconnect();

    const resetRoom = await resetLobbyPromise;
    expect(resetRoom.phase).toBe('lobby');
    expect(resetRoom.players).toHaveLength(0);
  });

  it('cleans up old room and notifies players when screen creates a new room or host joins another room', async () => {
    const screen1 = await connectSocket();
    const screen2 = await connectSocket();
    const p1 = await connectSocket();
    const p2 = await connectSocket();

    const r1 = await new Promise<{ ok: true; room: RoomState }>((resolve) => {
      screen1.emit('screen:createRoom', resolve);
    });
    const r2 = await new Promise<{ ok: true; room: RoomState }>((resolve) => {
      screen2.emit('screen:createRoom', resolve);
    });

    await new Promise<any>((resolve) => {
      p1.emit('player:joinRoom', { code: r1.room.code, name: 'Host1' }, resolve);
    });
    await new Promise<any>((resolve) => {
      p2.emit('player:joinRoom', { code: r1.room.code, name: 'Pemain2' }, resolve);
    });

    // Host p1 joins room 2 directly -> p2 in room 1 must inherit Host!
    const hostTransferred = waitForEvent<RoomState>(
      p2,
      'room:update',
      (r) => r.code === r1.room.code && r.players.length === 1 && r.players[0].isHost,
    );
    const joinR2 = await new Promise<any>((resolve) => {
      p1.emit('player:joinRoom', { code: r2.room.code, name: 'Host1' }, resolve);
    });
    expect(joinR2.ok).toBe(true);
    const updatedR1 = await hostTransferred;
    expect(updatedR1.players[0].name).toBe('Pemain2');

    // Screen 1 creates a brand new room -> remaining player p2 in old room receives room:closed
    const closedPromise = waitForEvent<{ reason: string }>(p2, 'room:closed');
    const r1New = await new Promise<{ ok: true; room: RoomState }>((resolve) => {
      screen1.emit('screen:createRoom', resolve);
    });
    expect(r1New.room.code).not.toBe(r1.room.code);
    const closedPayload = await closedPromise;
    expect(closedPayload.reason.length).toBeGreaterThan(0);
  });

  it('emits fresh game:state before room:update when starting a game', async () => {
    const screen = await connectSocket();
    const p1 = await connectSocket();
    const p2 = await connectSocket();

    const created = await new Promise<{ ok: true; room: RoomState }>((resolve) => {
      screen.emit('screen:createRoom', resolve);
    });
    await new Promise<any>((resolve) => {
      p1.emit('player:joinRoom', { code: created.room.code, name: 'A' }, resolve);
    });
    await new Promise<any>((resolve) => {
      p2.emit('player:joinRoom', { code: created.room.code, name: 'B' }, resolve);
    });

    const eventOrder: string[] = [];
    const bothReceived = new Promise<void>((resolve) => {
      const onState = () => {
        eventOrder.push('game:state');
        if (eventOrder.includes('room:update')) resolve();
      };
      const onRoom = (r: RoomState) => {
        if (r.phase === 'playing') {
          eventOrder.push('room:update');
          if (eventOrder.includes('game:state')) resolve();
        }
      };
      screen.once('game:state', onState);
      screen.on('room:update', onRoom);
    });

    p1.emit('host:startGame');
    await bothReceived;
    expect(eventOrder[0]).toBe('game:state');
    expect(eventOrder[1]).toBe('room:update');
  });

  it('handles remote navigate/confirm/back and ignores non-host spoofing', async () => {
    const screen = await connectSocket();
    const p1 = await connectSocket();
    const p2 = await connectSocket();

    const created = await new Promise<{ ok: true; room: RoomState }>((resolve) => {
      screen.emit('screen:createRoom', resolve);
    });
    const code = created.room.code;

    await new Promise<any>((resolve) => {
      p1.emit('player:joinRoom', { code, name: 'Host', avatar: '🦊', color: '#A5D7E8' }, resolve);
    });
    const crewStage = await waitForEvent<RoomState>(screen, 'room:update', (r) => r.players.length === 1);
    expect(crewStage.lobbyStage).toBe('crew');

    await new Promise<any>((resolve) => {
      p2.emit('player:joinRoom', { code, name: 'Tamu', avatar: '🐼' }, resolve);
    });
    await waitForEvent<RoomState>(screen, 'room:update', (r) => r.players.length === 2);

    // non-host navigate ignored
    p2.emit('remote:navigate', { direction: 'right' });
    await new Promise((r) => setTimeout(r, 80));
    // host navigate works
    const nav = waitForEvent<RoomState>(screen, 'room:update', (r) => r.selectedGame === 'quiz');
    p1.emit('remote:navigate', { direction: 'right' });
    const afterNav = await nav;
    expect(afterNav.selectedGame).toBe('quiz');

    // host confirm -> launch
    const launch = waitForEvent<RoomState>(screen, 'room:update', (r) => r.lobbyStage === 'launch');
    p1.emit('remote:confirm');
    const afterConfirm = await launch;
    expect(afterConfirm.lobbyStage).toBe('launch');

    // host back -> crew
    const back = waitForEvent<RoomState>(screen, 'room:update', (r) => r.lobbyStage === 'crew');
    p1.emit('remote:back');
    const afterBack = await back;
    expect(afterBack.lobbyStage).toBe('crew');

    // non-host spoofing confirm ignored
    p2.emit('remote:confirm');
    await new Promise((r) => setTimeout(r, 80));
    // verify still crew by doing a valid host nav and checking stage
    const stillCrew = waitForEvent<RoomState>(screen, 'room:update', (r) => r.selectedGame === 'tap-race');
    p1.emit('remote:navigate', { direction: 'right' });
    const after = await stillCrew;
    expect(after.lobbyStage).toBe('crew');
  });
});
