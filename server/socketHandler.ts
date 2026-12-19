import type { Server } from 'socket.io';
import { MIN_PLAYERS } from '../shared/constants';
import type {
  ClientToServerEvents,
  GameId,
  GameState,
  QuizCategory,
  RoomState,
  RoundResult,
  ServerToClientEvents,
  SfxType,
  SumoMode,
} from '../shared/types';
import { BotDriver } from './botDriver';
import { QuizEngine } from './games/quizEngine';
import { SumoEngine } from './games/sumoEngine';
import { TapRaceEngine } from './games/tapRaceEngine';
import type { RoomManager } from './roomManager';

type TypedIO = Server<ClientToServerEvents, ServerToClientEvents>;

type AnyEngine = SumoEngine | QuizEngine | TapRaceEngine;

interface ActiveGame {
  gameId: GameId;
  engine: AnyEngine;
  interval: ReturnType<typeof setInterval>;
  lastTickMs: number;
  botDriver?: BotDriver;
}

const KNOWN_SFX = new Set<string>([
  'join',
  'start',
  'bump',
  'fall',
  'tap',
  'boost',
  'counter',
  'clash',
  'shiko',
  'powerup',
  'correct',
  'wrong',
  'win',
  'reveal',
]);

export function registerSocketHandlers(
  io: TypedIO,
  roomManager: RoomManager,
): { stopAllLoops: () => void } {
  const activeGames = new Map<string, ActiveGame>();
  const lastTapSfxByRoom = new Map<string, number>();
  const sumoMatch = new Map<string, { mode: SumoMode; round: number; totalRounds: number }>();

  const stopRoomGame = (code: string) => {
    const active = activeGames.get(code);
    if (active) {
      clearInterval(active.interval);
      activeGames.delete(code);
    }
    lastTapSfxByRoom.delete(code);
  };

  const stopAllLoops = () => {
    for (const code of Array.from(activeGames.keys())) {
      stopRoomGame(code);
    }
  };

  const emitRoomUpdate = (room: RoomState) => {
    io.to(room.code).emit('room:update', room);
  };

  const emitEventsAsSfx = (code: string, events: string[]) => {
    for (const ev of events) {
      if (KNOWN_SFX.has(ev)) {
        io.to(code).emit('game:sfx', ev as SfxType);
      }
    }
  };

  const finishGame = (room: RoomState, finalState: GameState, result: RoundResult) => {
    stopRoomGame(room.code);
    roomManager.addScores(room.code, result.deltas);

    const scoreMap = new Map(room.players.map((p) => [p.id, p.score]));
    const enrichedResult: RoundResult = {
      ...result,
      standings: result.standings.map((s) => ({
        ...s,
        totalScore: scoreMap.get(s.playerId) ?? s.pointsEarned,
      })),
    };

    roomManager.setLastResults(room.code, enrichedResult);
    roomManager.setPhase(room.code, 'results');

    io.to(room.code).emit('game:state', finalState);
    io.to(room.code).emit('game:results', enrichedResult);
    emitRoomUpdate(room);
  };

  const startRoomGame = (room: RoomState) => {
    stopRoomGame(room.code);

    let engine: AnyEngine;
    let tickIntervalMs: number;

    if (room.selectedGame === 'sumo') {
      const inProgress = sumoMatch.get(room.code);

      if (inProgress && inProgress.round < inProgress.totalRounds) {
        // Continuing mid-match: next round skips Title, starts on Countdown
        const nextRound = inProgress.round + 1;
        sumoMatch.set(room.code, {
          ...inProgress,
          round: nextRound,
        });
        engine = new SumoEngine(room.players, {
          mode: inProgress.mode,
          round: nextRound,
          totalRounds: inProgress.totalRounds,
          initialSubphase: 'countdown',
        });
      } else {
        // Fresh start (from lobby, or playAgain after final round): Title & Mode Select
        const mode: SumoMode = inProgress?.mode ?? 'classic';
        const totalRounds = mode === 'sudden-death' ? 1 : 3;
        sumoMatch.set(room.code, { mode, round: 1, totalRounds });
        engine = new SumoEngine(room.players, {
          mode,
          round: 1,
          totalRounds,
          initialSubphase: 'title',
        });
      }
      tickIntervalMs = Math.round(1000 / 30); // 30 Hz
    } else if (room.selectedGame === 'quiz') {
      engine = new QuizEngine(room.players, {
        initialSubphase: 'setup',
        totalRounds: 10,
        questionDuration: 10,
        category: 'mixed',
      });
      tickIntervalMs = 100; // 10 Hz
    } else {
      engine = new TapRaceEngine(room.players);
      tickIntervalMs = 100; // 10 Hz
    }

    roomManager.setLastResults(room.code, null);
    roomManager.setPhase(room.code, 'playing');

    const botIds = room.players.filter((p) => p.isBot).map((p) => p.id);
    const botDriver = botIds.length > 0 ? new BotDriver(botIds) : undefined;

    io.to(room.code).emit('game:state', engine.getState());
    emitRoomUpdate(room);
    io.to(room.code).emit('game:sfx', 'start');

    const active: ActiveGame = {
      gameId: room.selectedGame,
      engine,
      botDriver,
      lastTickMs: Date.now(),
      interval: setInterval(() => {
        const currentRoom = roomManager.getRoom(room.code);
        if (!currentRoom || currentRoom.phase !== 'playing') {
          stopRoomGame(room.code);
          return;
        }

        const now = Date.now();
        const dtSeconds = Math.max(0, (now - active.lastTickMs) / 1000);
        active.lastTickMs = now;

        if (active.botDriver) {
          if (active.engine instanceof SumoEngine) {
            active.botDriver.stepSumo(active.engine, dtSeconds);
          } else if (active.engine instanceof QuizEngine) {
            active.botDriver.stepQuiz(active.engine, dtSeconds);
          } else if (active.engine instanceof TapRaceEngine) {
            active.botDriver.stepTapRace(active.engine, dtSeconds);
          }
        }

        const tickRes =
          active.engine instanceof TapRaceEngine
            ? active.engine.tick(dtSeconds, now)
            : active.engine.tick(dtSeconds);

        emitEventsAsSfx(room.code, tickRes.events);

        if (tickRes.finished && tickRes.result) {
          finishGame(currentRoom, tickRes.state, tickRes.result);
        } else {
          io.to(room.code).emit('game:state', tickRes.state);
        }
      }, tickIntervalMs),
    };

    activeGames.set(room.code, active);
  };

  const handleSocketLeave = (
    socket: Parameters<Parameters<TypedIO['on']>[1]>[0],
  ) => {
    const res = roomManager.leaveSocket(socket.id);
    if (!res.room) return;

    socket.leave(res.room.code);

    if (res.roomClosed) {
      stopRoomGame(res.room.code);
      sumoMatch.delete(res.room.code);
      io.to(res.room.code).emit('room:closed', {
        reason: 'Layar utama terputus. Sesi room telah ditutup.',
      });
      return;
    }

    if (res.removedPlayer) {
      const active = activeGames.get(res.room.code);
      if (active) {
        active.engine.removePlayer(res.removedPlayer.id);
      }

      if (res.room.players.length === 0 && res.room.phase !== 'lobby') {
        stopRoomGame(res.room.code);
        sumoMatch.delete(res.room.code);
        roomManager.setPhase(res.room.code, 'lobby');
      }

      emitRoomUpdate(res.room);
    }
  };

  io.on('connection', (socket) => {
    socket.on('screen:createRoom', (callback) => {
      handleSocketLeave(socket);
      const room = roomManager.createRoom(socket.id);
      socket.join(room.code);
      if (typeof callback === 'function') {
        callback({ ok: true, room });
      }
      emitRoomUpdate(room);
    });

    socket.on('player:joinRoom', (payload, callback) => {
      const code = payload && typeof payload === 'object' ? payload.code : '';
      const name = payload && typeof payload === 'object' ? payload.name : '';
      const avatar = payload && typeof payload === 'object' ? payload.avatar : undefined;
      const color = payload && typeof payload === 'object' ? (payload as { color?: unknown }).color : undefined;

      const normalizedCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
      const prevInfo = roomManager.getRoomBySocket(socket.id);
      if (prevInfo && prevInfo.room.code !== normalizedCode) {
        handleSocketLeave(socket);
      }

      const res = roomManager.joinRoom(code, socket.id, name, avatar, color as string | undefined);
      if (!res.ok) {
        if (typeof callback === 'function') {
          callback(res);
        }
        return;
      }

      socket.join(res.room.code);
      if (typeof callback === 'function') {
        callback(res);
      }
      io.to(res.room.code).emit('game:sfx', 'join');
      emitRoomUpdate(res.room);
    });

    socket.on('room:leave', () => {
      handleSocketLeave(socket);
    });

    socket.on('room:addBot', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info) return;
      if (info.room.phase !== 'lobby') return;
      if (info.role !== 'screen' && !(info.role === 'player' && roomManager.isHost(info.room.code, socket.id))) return;

      const res = roomManager.addBot(info.room.code);
      if (res.ok) {
        emitRoomUpdate(res.room);
        io.to(info.room.code).emit('game:sfx', 'join');
      }
    });

    socket.on('room:removeBot', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info) return;
      if (info.room.phase !== 'lobby') return;
      if (info.role !== 'screen' && !(info.role === 'player' && roomManager.isHost(info.room.code, socket.id))) return;

      const playerId =
        payload && typeof payload === 'object' && typeof payload.playerId === 'string'
          ? payload.playerId
          : undefined;
      const updated = roomManager.removeBot(info.room.code, playerId);
      if (updated) {
        emitRoomUpdate(updated);
      }
    });

    socket.on('host:selectGame', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      if (info.room.phase !== 'lobby') return;
      if (!payload || typeof payload !== 'object') return;

      const res = roomManager.selectGame(info.room.code, socket.id, payload.gameId);
      if (res.ok) {
        if (payload.gameId !== 'sumo') {
          sumoMatch.delete(info.room.code);
        }
        emitRoomUpdate(res.room);
      }
    });

    socket.on('host:startGame', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      if (!roomManager.isHost(info.room.code, socket.id)) return;
      if (info.room.phase !== 'lobby') return;
      if (info.room.players.length < MIN_PLAYERS) return;

      startRoomGame(info.room);
    });

    socket.on('host:playAgain', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      if (!roomManager.isHost(info.room.code, socket.id)) return;
      if (info.room.phase !== 'results') return;
      if (info.room.players.length < MIN_PLAYERS) return;

      startRoomGame(info.room);
    });

    socket.on('host:returnToLobby', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      if (!roomManager.isHost(info.room.code, socket.id)) return;

      stopRoomGame(info.room.code);
      sumoMatch.delete(info.room.code);
      roomManager.setPhase(info.room.code, 'lobby');
      emitRoomUpdate(info.room);
    });

    socket.on('remote:navigate', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      if (!roomManager.isHost(info.room.code, socket.id)) return;
      if (!payload || typeof payload !== 'object') return;

      const active = activeGames.get(info.room.code);
      if (info.room.phase === 'playing' && active?.engine instanceof QuizEngine) {
        const state = active.engine.getState();
        if (state.subphase === 'setup') {
          const order: QuizCategory[] = ['mixed', 'math', 'general', 'flags'];
          const cur = order.indexOf(state.selectedCategory);
          const next =
            order[(cur + (payload.direction === 'left' ? -1 : 1) + order.length) % order.length];
          if (active.engine.setCategory(next)) {
            io.to(info.room.code).emit('game:state', active.engine.getState());
          }
        }
        return;
      }

      if (info.room.phase === 'playing' && active?.engine instanceof SumoEngine) {
        const state = active.engine.getState();
        if (state.subphase === 'title') {
          const nextMode: SumoMode = state.mode === 'classic' ? 'sudden-death' : 'classic';
          if (active.engine.setMode(nextMode)) {
            const match = sumoMatch.get(info.room.code);
            if (match) {
              sumoMatch.set(info.room.code, {
                ...match,
                mode: nextMode,
                totalRounds: nextMode === 'sudden-death' ? 1 : 3,
              });
            }
            io.to(info.room.code).emit('game:state', active.engine.getState());
          }
        }
        return;
      }

      if (info.room.phase !== 'lobby') return;
      if (info.room.lobbyStage === 'launch') return;

      if (roomManager.navigateGame(info.room.code, socket.id, payload.direction)) {
        emitRoomUpdate(info.room);
      }
    });

    socket.on('controller:sumoDash', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;

      const active = activeGames.get(info.room.code);
      if (active?.engine instanceof SumoEngine) {
        const accepted = active.engine.dash(socket.id);
        if (accepted) {
          io.to(info.room.code).emit('game:sfx', 'boost');
          io.to(info.room.code).emit('game:state', active.engine.getState());
        }
      }
    });

    socket.on('controller:sumoChargeStart', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      const active = activeGames.get(info.room.code);
      if (active?.engine instanceof SumoEngine) {
        if (active.engine.startCharge(socket.id)) {
          io.to(info.room.code).emit('game:state', active.engine.getState());
        }
      }
    });

    socket.on('controller:sumoChargeRelease', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      const active = activeGames.get(info.room.code);
      if (active?.engine instanceof SumoEngine) {
        if (active.engine.releaseCharge(socket.id)) {
          io.to(info.room.code).emit('game:sfx', 'boost');
          io.to(info.room.code).emit('game:state', active.engine.getState());
        }
      }
    });

    socket.on('controller:sumoGuard', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      const active = activeGames.get(info.room.code);
      if (active?.engine instanceof SumoEngine) {
        if (active.engine.setGuard(socket.id, Boolean(payload?.active))) {
          io.to(info.room.code).emit('game:state', active.engine.getState());
        }
      }
    });

    socket.on('sumo:selectMode', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info) return;
      if (info.role === 'player' && !roomManager.isHost(info.room.code, socket.id)) return;
      if (info.role === 'screen') {
        // screen role may also select
      }
      if (!payload || typeof payload !== 'object') return;
      if (payload.mode !== 'classic' && payload.mode !== 'sudden-death') return;

      const active = activeGames.get(info.room.code);
      if (!(active?.engine instanceof SumoEngine)) return;

      if (active.engine.setMode(payload.mode)) {
        const match = sumoMatch.get(info.room.code);
        if (match) {
          sumoMatch.set(info.room.code, {
            ...match,
            mode: payload.mode,
            totalRounds: payload.mode === 'sudden-death' ? 1 : 3,
          });
        }
        io.to(info.room.code).emit('game:state', active.engine.getState());
      }
    });

    socket.on('sumo:startRound', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info) return;
      if (info.role === 'player' && !roomManager.isHost(info.room.code, socket.id)) return;

      if (info.room.phase === 'playing') {
        const active = activeGames.get(info.room.code);
        if (active?.engine instanceof SumoEngine) {
          const state = active.engine.getState();
          if (state.subphase === 'title') {
            if (active.engine.startCountdown()) {
              io.to(info.room.code).emit('game:state', active.engine.getState());
              io.to(info.room.code).emit('game:sfx', 'join');
            }
          }
        }
        return;
      }

      if (info.room.phase === 'results' && info.room.selectedGame === 'sumo') {
        if (info.room.players.length < MIN_PLAYERS) return;
        startRoomGame(info.room);
      }
    });
    socket.on('remote:confirm', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      if (!roomManager.isHost(info.room.code, socket.id)) return;

      const active = activeGames.get(info.room.code);
      if (info.room.phase === 'playing' && active?.engine instanceof QuizEngine) {
        const state = active.engine.getState();
        if (state.subphase === 'setup' && active.engine.startQuiz()) {
          io.to(info.room.code).emit('game:state', active.engine.getState());
          io.to(info.room.code).emit('game:sfx', 'start');
        }
        return;
      }

      if (info.room.phase === 'playing' && active?.engine instanceof SumoEngine) {
        const state = active.engine.getState();
        if (state.subphase === 'title') {
          if (active.engine.startCountdown()) {
            io.to(info.room.code).emit('game:state', active.engine.getState());
          }
        }
        return;
      }

      if (info.room.phase !== 'lobby') return;
      if (info.room.players.length < 1) return;

      roomManager.setLobbyStage(info.room.code, 'launch');
      emitRoomUpdate(info.room);
      io.to(info.room.code).emit('game:sfx', 'join');
    });

    socket.on('remote:back', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      if (!roomManager.isHost(info.room.code, socket.id)) return;
      if (info.room.phase === 'playing') {
        const active = activeGames.get(info.room.code);
        if (active?.engine instanceof QuizEngine && active.engine.getState().subphase === 'setup') {
          stopRoomGame(info.room.code);
          roomManager.setPhase(info.room.code, 'lobby');
          emitRoomUpdate(info.room);
          return;
        }
        return;
      }
      if (info.room.phase === 'lobby') {
        roomManager.setLobbyStage(info.room.code, 'crew');
        emitRoomUpdate(info.room);
      } else if (info.room.phase === 'results') {
        stopRoomGame(info.room.code);
        sumoMatch.delete(info.room.code);
        roomManager.setPhase(info.room.code, 'lobby');
        roomManager.setLobbyStage(info.room.code, 'crew');
        emitRoomUpdate(info.room);
      }
    });

    socket.on('screen:selectGame', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'screen') return;
      if (!payload || typeof payload !== 'object') return;

      const updated = roomManager.selectGameByScreen(info.room.code, payload.gameId);
      if (updated) {
        if (payload.gameId !== 'sumo') {
          sumoMatch.delete(info.room.code);
        }
        emitRoomUpdate(updated);
      }
    });

    socket.on('screen:setLobbyStage', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'screen') return;
      if (!payload || typeof payload !== 'object') return;
      if (payload.stage !== 'station' && payload.stage !== 'crew' && payload.stage !== 'launch') return;

      const updated = roomManager.setLobbyStage(info.room.code, payload.stage);
      if (updated) {
        emitRoomUpdate(updated);
      }
    });

    socket.on('screen:startGame', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'screen') return;
      if (info.room.phase !== 'lobby') return;
      if (info.room.players.length < MIN_PLAYERS) return;

      startRoomGame(info.room);
    });

    socket.on('controller:sumoInput', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      if (!payload || typeof payload !== 'object') return;

      const active = activeGames.get(info.room.code);
      if (active?.engine instanceof SumoEngine) {
        active.engine.setInput(socket.id, payload.dx, payload.dy);
      }
    });

    socket.on('controller:quizAnswer', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;
      if (!payload || typeof payload !== 'object') return;

      const active = activeGames.get(info.room.code);
      if (active?.engine instanceof QuizEngine) {
        const accepted = active.engine.submitAnswer(socket.id, payload.optionIndex);
        if (accepted) {
          io.to(info.room.code).emit('game:state', active.engine.getState());
        }
      }
    });

    socket.on('quiz:selectCategory', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info) return;
      if (info.role !== 'screen' && !(info.role === 'player' && roomManager.isHost(info.room.code, socket.id))) return;
      if (!payload || typeof payload !== 'object') return;
      const category = payload.category;
      if (!['math', 'general', 'flags', 'mixed'].includes(category)) return;

      const active = activeGames.get(info.room.code);
      if (!(active?.engine instanceof QuizEngine)) return;
      if (info.room.phase !== 'playing') return;

      if (active.engine.setCategory(category as QuizCategory)) {
        io.to(info.room.code).emit('game:state', active.engine.getState());
      }
    });

    socket.on('quiz:selectDuration', (payload) => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info) return;
      if (info.role !== 'screen' && !(info.role === 'player' && roomManager.isHost(info.room.code, socket.id))) return;
      if (!payload || typeof payload !== 'object') return;
      const duration = payload.duration;
      if (duration !== 5 && duration !== 10 && duration !== 15) return;

      const active = activeGames.get(info.room.code);
      if (!(active?.engine instanceof QuizEngine)) return;
      if (info.room.phase !== 'playing') return;

      if (active.engine.setDuration(duration as 5 | 10 | 15)) {
        io.to(info.room.code).emit('game:state', active.engine.getState());
      }
    });

    socket.on('quiz:startQuiz', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info) return;
      if (info.role !== 'screen' && !(info.role === 'player' && roomManager.isHost(info.room.code, socket.id))) return;

      const active = activeGames.get(info.room.code);
      if (!(active?.engine instanceof QuizEngine)) return;
      if (info.room.phase !== 'playing') return;

      if (active.engine.startQuiz()) {
        io.to(info.room.code).emit('game:state', active.engine.getState());
        io.to(info.room.code).emit('game:sfx', 'start');
      }
    });

    socket.on('controller:tap', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;

      const active = activeGames.get(info.room.code);
      if (active?.engine instanceof TapRaceEngine) {
        const accepted = active.engine.tap(socket.id);
        if (accepted) {
          const now = Date.now();
          const last = lastTapSfxByRoom.get(info.room.code) ?? 0;
          if (now - last >= 80) {
            lastTapSfxByRoom.set(info.room.code, now);
            io.to(info.room.code).emit('game:sfx', 'tap');
          }
        }
      }
    });

    socket.on('controller:boost', () => {
      const info = roomManager.getRoomBySocket(socket.id);
      if (!info || info.role !== 'player') return;

      const active = activeGames.get(info.room.code);
      if (active?.engine instanceof TapRaceEngine) {
        const accepted = active.engine.boost(socket.id);
        if (accepted) {
          io.to(info.room.code).emit('game:sfx', 'boost');
          io.to(info.room.code).emit('game:state', active.engine.getState());
        }
      }
    });

    socket.on('disconnect', () => {
      handleSocketLeave(socket);
    });
  });

  return { stopAllLoops };
}
