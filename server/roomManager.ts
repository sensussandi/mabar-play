import {
  AVATARS,
  GAME_CATALOG,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  PLAYER_COLORS,
  PROFILE_COLORS,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
} from '../shared/constants';
import { BotDriver } from './botDriver';
import type {
  GameId,
  LobbyStage,
  Player,
  RemoteDirection,
  RoomPhase,
  RoomState,
  RoundResult,
} from '../shared/types';

interface SocketRef {
  code: string;
  role: 'screen' | 'player';
}

const VALID_GAME_IDS = new Set<string>(GAME_CATALOG.map((g) => g.id));

export class RoomManager {
  private readonly rooms = new Map<string, RoomState>();
  private readonly socketIndex = new Map<string, SocketRef>();
  private joinCounter = 0;

  createRoom(screenSocketId: string): RoomState {
    if (this.socketIndex.has(screenSocketId)) {
      this.leaveSocket(screenSocketId);
    }

    const code = this.generateUniqueCode();
    const room: RoomState = {
      code,
      screenSocketId,
      phase: 'lobby',
      lobbyStage: 'station',
      selectedGame: 'sumo',
      players: [],
      lastResults: null,
    };

    this.rooms.set(code, room);
    this.socketIndex.set(screenSocketId, { code, role: 'screen' });
    return room;
  }

  getRoom(code: string): RoomState | undefined {
    if (typeof code !== 'string') return undefined;
    return this.rooms.get(code.trim().toUpperCase());
  }

  getRoomBySocket(
    socketId: string,
  ): { room: RoomState; role: 'screen' | 'player'; player?: Player } | undefined {
    const ref = this.socketIndex.get(socketId);
    if (!ref) return undefined;
    const room = this.rooms.get(ref.code);
    if (!room) {
      this.socketIndex.delete(socketId);
      return undefined;
    }

    if (ref.role === 'player') {
      const player = room.players.find((p) => p.id === socketId);
      return { room, role: 'player', player };
    }

    return { room, role: 'screen' };
  }

  joinRoom(
    code: string,
    socketId: string,
    name: string,
    avatar?: string,
    color?: string,
  ): { ok: true; room: RoomState; player: Player } | { ok: false; error: string } {
    if (typeof code !== 'string') {
      return { ok: false, error: 'Kode room tidak valid.' };
    }

    const normalizedCode = code.trim().toUpperCase();
    const room = this.rooms.get(normalizedCode);
    if (!room) {
      return { ok: false, error: 'Room tidak ditemukan. Periksa lagi kode room-nya!' };
    }

    if (room.screenSocketId === socketId) {
      return {
        ok: false,
        error: 'Tab ini sedang menjadi Layar Utama. Buka tab baru untuk Controller HP!',
      };
    }

    if (room.phase !== 'lobby') {
      return {
        ok: false,
        error: 'Permainan sedang berlangsung. Tunggu sampai kembali ke lobi ya!',
      };
    }

    const existingIndex = room.players.findIndex((p) => p.id === socketId);
    if (existingIndex === -1 && room.players.length >= MAX_PLAYERS) {
      return {
        ok: false,
        error: `Room sudah penuh (maksimal ${MAX_PLAYERS} pemain).`,
      };
    }

    const trimmedName = typeof name === 'string' ? name.trim() : '';
    if (!trimmedName) {
      return { ok: false, error: 'Nama pemain wajib diisi.' };
    }
    const safeName = trimmedName.slice(0, MAX_NAME_LENGTH);

    // If this socket was in another room, remove it cleanly first.
    const previous = this.socketIndex.get(socketId);
    if (previous && previous.code !== normalizedCode) {
      this.leaveSocket(socketId);
    }

    const usedColors = new Set(room.players.map((p) => p.color));
    const allowedColors = new Set<string>([...PROFILE_COLORS, ...PLAYER_COLORS]);
    const requestedColor = typeof color === 'string' && allowedColors.has(color) ? color : undefined;
    const assignedColor =
      requestedColor ??
      PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
      PLAYER_COLORS[room.players.length % PLAYER_COLORS.length];

    const usedAvatars = new Set(room.players.map((p) => p.avatar));
    const chosenAvatar =
      typeof avatar === 'string' && AVATARS.includes(avatar)
        ? avatar
        : (AVATARS.find((a) => !usedAvatars.has(a)) ??
          AVATARS[room.players.length % AVATARS.length]);

    if (existingIndex !== -1) {
      const existing = room.players[existingIndex];
      existing.name = safeName;
      existing.avatar = chosenAvatar;
      if (requestedColor) existing.color = requestedColor;
      return { ok: true, room, player: existing };
    }

    const hasHumanHost = room.players.some((p) => !p.isBot && p.isHost);
    const isHost = !hasHumanHost;
    const player: Player = {
      id: socketId,
      name: safeName,
      avatar: chosenAvatar,
      color: assignedColor,
      score: 0,
      isHost,
      joinedAt: ++this.joinCounter,
    };

    room.players.push(player);
    this.socketIndex.set(socketId, { code: normalizedCode, role: 'player' });
    if (room.lobbyStage === 'station') {
      room.lobbyStage = 'crew';
    }

    return { ok: true, room, player };
  }

  leaveSocket(socketId: string): {
    room?: RoomState;
    role?: 'screen' | 'player';
    removedPlayer?: Player;
    roomClosed: boolean;
  } {
    const ref = this.socketIndex.get(socketId);
    if (!ref) {
      return { roomClosed: false };
    }

    const room = this.rooms.get(ref.code);
    this.socketIndex.delete(socketId);

    if (!room) {
      return { roomClosed: false };
    }

    if (ref.role === 'screen') {
      for (const player of room.players) {
        this.socketIndex.delete(player.id);
      }
      this.rooms.delete(room.code);
      return { room, role: 'screen', roomClosed: true };
    }

    const idx = room.players.findIndex((p) => p.id === socketId);
    if (idx === -1) {
      return { room, role: 'player', roomClosed: false };
    }

    const [removedPlayer] = room.players.splice(idx, 1);

    if (removedPlayer.isHost && room.players.length > 0) {
      // Transfer Host to the next oldest connected human player
      let oldestHuman: Player | undefined;
      for (const p of room.players) {
        if (p.isBot) continue;
        if (!oldestHuman || p.joinedAt < oldestHuman.joinedAt) {
          oldestHuman = p;
        }
      }
      if (oldestHuman) {
        oldestHuman.isHost = true;
      }
    }
    if (room.players.length === 0) {
      room.lobbyStage = 'station';
    }

    return {
      room,
      role: 'player',
      removedPlayer,
      roomClosed: false,
    };
  }

  addBot(code: string): { ok: true; room: RoomState; bot: Player } | { ok: false; error: string } {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'lobby') return { ok: false, error: 'Room tidak valid atau game sudah mulai.' };
    if (room.players.length >= MAX_PLAYERS) return { ok: false, error: 'Room penuh.' };

    const { name, color, avatar } = BotDriver.getNextBotDetails(room.players);
    const bot: Player = {
      id: `bot_${Math.random().toString(36).slice(2, 10)}`,
      name,
      avatar,
      color,
      score: 0,
      isHost: false,
      joinedAt: ++this.joinCounter,
      isBot: true,
    };

    room.players.push(bot);
    if (room.lobbyStage === 'station') room.lobbyStage = 'crew';
    return { ok: true, room, bot };
  }

  removeBot(code: string, playerId?: string): RoomState | null {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'lobby') return null;

    const bots = room.players.filter((p) => p.isBot);
    const targetBot = playerId ? bots.find((b) => b.id === playerId) : bots[bots.length - 1];
    if (!targetBot) return null;

    room.players = room.players.filter((p) => p.id !== targetBot.id);
    this.socketIndex.delete(targetBot.id);
    if (room.players.length === 0) room.lobbyStage = 'station';
    return room;
  }


  selectGame(
    code: string,
    socketId: string,
    gameId: GameId,
  ): { ok: true; room: RoomState } | { ok: false; error: string } {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Room tidak ditemukan.' };
    }

    if (!this.isHost(room.code, socketId)) {
      return { ok: false, error: 'Hanya Host yang dapat memilih game.' };
    }

    if (!VALID_GAME_IDS.has(gameId)) {
      return { ok: false, error: 'Game tidak dikenal.' };
    }

    room.selectedGame = gameId;
    return { ok: true, room };
  }

  setPhase(code: string, phase: RoomPhase): RoomState | undefined {
    const room = this.getRoom(code);
    if (!room) return undefined;
    room.phase = phase;
    if (phase === 'lobby') {
      room.lastResults = null;
      room.lobbyStage = room.players.length > 0 ? 'crew' : 'station';
    }
    return room;
  }

  navigateGame(code: string, socketId: string, direction: RemoteDirection): boolean {
    const room = this.getRoom(code);
    if (!room) return false;
    if (room.phase !== 'lobby') return false;
    if (!this.isHost(room.code, socketId)) return false;
    if (direction !== 'up' && direction !== 'down' && direction !== 'left' && direction !== 'right') {
      return false;
    }

    const currentIndex = GAME_CATALOG.findIndex((g) => g.id === room.selectedGame);
    const idx = currentIndex === -1 ? 0 : currentIndex;
    const step = direction === 'right' || direction === 'down' ? 1 : -1;
    room.selectedGame = GAME_CATALOG[(idx + step + GAME_CATALOG.length) % GAME_CATALOG.length].id;
    return true;
  }

  setLobbyStage(code: string, stage: LobbyStage): RoomState | undefined {
    const room = this.getRoom(code);
    if (!room) return undefined;
    if (stage === 'station' || stage === 'crew' || stage === 'launch') {
      room.lobbyStage = stage;
    }
    return room;
  }

  selectGameByScreen(code: string, gameId: GameId): RoomState | undefined {
    const room = this.getRoom(code);
    if (!room) return undefined;
    if (VALID_GAME_IDS.has(gameId)) {
      room.selectedGame = gameId;
    }
    return room;
  }

  setLastResults(code: string, results: RoundResult | null): RoomState | undefined {
    const room = this.getRoom(code);
    if (!room) return undefined;
    room.lastResults = results;
    return room;
  }

  addScores(code: string, deltas: Record<string, number>): RoomState | undefined {
    const room = this.getRoom(code);
    if (!room) return undefined;

    for (const player of room.players) {
      const delta = deltas[player.id];
      if (typeof delta === 'number' && Number.isFinite(delta)) {
        player.score += delta;
      }
    }

    return room;
  }

  isHost(code: string, socketId: string): boolean {
    const room = this.getRoom(code);
    if (!room) return false;
    return room.players.some((p) => p.id === socketId && p.isHost);
  }

  private generateUniqueCode(): string {
    for (let attempt = 0; attempt < 500; attempt++) {
      let code = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        const idx = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length);
        code += ROOM_CODE_ALPHABET[idx];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error('Gagal membuat kode room unik.');
  }
}
