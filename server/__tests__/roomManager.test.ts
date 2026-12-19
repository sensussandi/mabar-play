import { describe, expect, it } from 'vitest';
import {
  AVATARS,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  PLAYER_COLORS,
  PROFILE_COLORS,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
} from '../../shared/constants';
import { RoomManager } from '../roomManager';

describe('RoomManager', () => {
  it('creates a room with a valid 4-char unambiguous code and initial lobby state', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');

    expect(room.code).toHaveLength(ROOM_CODE_LENGTH);
    for (const ch of room.code) {
      expect(ROOM_CODE_ALPHABET).toContain(ch);
    }
    expect(room.screenSocketId).toBe('screen-1');
    expect(room.phase).toBe('lobby');
    expect(room.selectedGame).toBe('sumo');
    expect(room.players).toEqual([]);
    expect(rm.getRoom(room.code)).toBeDefined();
    expect(rm.getRoomBySocket('screen-1')?.role).toBe('screen');
  });

  it('assigns Host to the first player and non-host to subsequent players', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');

    const p1 = rm.joinRoom(room.code, 'p1', 'Budi', '🦊');
    expect(p1.ok).toBe(true);
    if (!p1.ok) return;
    expect(p1.player.isHost).toBe(true);
    expect(p1.player.avatar).toBe('🦊');
    expect(rm.isHost(room.code, 'p1')).toBe(true);

    const p2 = rm.joinRoom(room.code, 'p2', 'Siti', '🐼');
    expect(p2.ok).toBe(true);
    if (!p2.ok) return;
    expect(p2.player.isHost).toBe(false);
    expect(p2.player.color).not.toBe(p1.player.color);
    expect(rm.isHost(room.code, 'p2')).toBe(false);
  });

  it('normalizes room code and nickname, rejects empty names, and slices >16 chars', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');

    const empty = rm.joinRoom(room.code, 'p-empty', '   ');
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.error.toLowerCase()).toContain('nama');
    }

    const paddedCode = `  ${room.code.toLowerCase()}  `;
    const longName = '  NamaPemainYangSangatPanjangSekali123  ';
    const joined = rm.joinRoom(paddedCode, 'p1', longName, 'invalid-avatar');
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;
    expect(joined.player.name).toBe('NamaPemainYangSa');
    expect(joined.player.name.length).toBe(MAX_NAME_LENGTH);
    expect(AVATARS).toContain(joined.player.avatar);
  });

  it('rejects joining nonexistent room, full room (9th player), or active game', () => {
    const rm = new RoomManager();

    const missing = rm.joinRoom('ZZZZ', 'p1', 'Andi');
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.error.toLowerCase()).toContain('room');
    }

    const room = rm.createRoom('screen-1');
    for (let i = 0; i < MAX_PLAYERS; i++) {
      const res = rm.joinRoom(room.code, `p-${i}`, `Pemain ${i + 1}`);
      expect(res.ok).toBe(true);
    }

    const ninth = rm.joinRoom(room.code, 'p-9', 'Pemain 9');
    expect(ninth.ok).toBe(false);
    if (!ninth.ok) {
      expect(ninth.error.toLowerCase()).toContain('penuh');
    }

    const room2 = rm.createRoom('screen-2');
    rm.joinRoom(room2.code, 'a1', 'Rina');
    rm.joinRoom(room2.code, 'a2', 'Doni');
    rm.setPhase(room2.code, 'playing');

    const midGame = rm.joinRoom(room2.code, 'a3', 'Tono');
    expect(midGame.ok).toBe(false);
    if (!midGame.ok) {
      expect(midGame.error.toLowerCase()).toContain('berlangsung');
    }
  });

  it('transfers Host to next oldest player on Host disconnect and closes room on screen disconnect', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');

    rm.joinRoom(room.code, 'p1', 'Satu');
    rm.joinRoom(room.code, 'p2', 'Dua');
    rm.joinRoom(room.code, 'p3', 'Tiga');

    const leftHost = rm.leaveSocket('p1');
    expect(leftHost.roomClosed).toBe(false);
    expect(leftHost.role).toBe('player');
    expect(leftHost.removedPlayer?.id).toBe('p1');
    expect(rm.isHost(room.code, 'p2')).toBe(true);
    expect(rm.isHost(room.code, 'p3')).toBe(false);
    expect(rm.getRoomBySocket('p1')).toBeUndefined();

    const screenLeft = rm.leaveSocket('screen-1');
    expect(screenLeft.roomClosed).toBe(true);
    expect(screenLeft.role).toBe('screen');
    expect(rm.getRoom(room.code)).toBeUndefined();
    expect(rm.getRoomBySocket('p2')).toBeUndefined();
    expect(rm.getRoomBySocket('p3')).toBeUndefined();
  });

  it('allows only Host to select a game and accumulates session scores', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');
    rm.joinRoom(room.code, 'p1', 'Host');
    rm.joinRoom(room.code, 'p2', 'Tamu');

    const nonHostSelect = rm.selectGame(room.code, 'p2', 'quiz');
    expect(nonHostSelect.ok).toBe(false);
    expect(rm.getRoom(room.code)?.selectedGame).toBe('sumo');

    const hostSelect = rm.selectGame(room.code, 'p1', 'quiz');
    expect(hostSelect.ok).toBe(true);
    expect(rm.getRoom(room.code)?.selectedGame).toBe('quiz');

    rm.addScores(room.code, { p1: 100, p2: 60 });
    rm.addScores(room.code, { p1: 50, p2: 90 });

    const updated = rm.getRoom(room.code)!;
    expect(updated.players.find((p) => p.id === 'p1')?.score).toBe(150);
    expect(updated.players.find((p) => p.id === 'p2')?.score).toBe(150);
  });

  it('rejects a screen socket attempting to join its own room as a player', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');

    const res = rm.joinRoom(room.code, 'screen-1', 'Layar');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.toLowerCase()).toContain('layar utama');
    }
    expect(rm.getRoom(room.code)?.players).toHaveLength(0);
    expect(rm.getRoomBySocket('screen-1')?.role).toBe('screen');
  });

  it('transitions lobbyStage station -> crew on join and -> station when all leave', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');
    expect(room.lobbyStage).toBe('station');

    rm.joinRoom(room.code, 'p1', 'Satu');
    expect(rm.getRoom(room.code)?.lobbyStage).toBe('crew');

    rm.joinRoom(room.code, 'p2', 'Dua');
    expect(rm.getRoom(room.code)?.lobbyStage).toBe('crew');

    rm.leaveSocket('p1');
    rm.leaveSocket('p2');
    expect(rm.getRoom(room.code)?.lobbyStage).toBe('station');
  });

  it('navigateGame wraps selection around catalog and rejects non-host', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');
    rm.joinRoom(room.code, 'p1', 'Host');
    rm.joinRoom(room.code, 'p2', 'Tamu');

    // Host moves right: sumo -> quiz
    expect(rm.navigateGame(room.code, 'p1', 'right')).toBe(true);
    expect(rm.getRoom(room.code)?.selectedGame).toBe('quiz');

    // Host moves right again: quiz -> tap-race
    rm.navigateGame(room.code, 'p1', 'down');
    expect(rm.getRoom(room.code)?.selectedGame).toBe('tap-race');

    // Wrap around forward: tap-race -> sumo
    rm.navigateGame(room.code, 'p1', 'right');
    expect(rm.getRoom(room.code)?.selectedGame).toBe('sumo');

    // Host moves left: sumo -> tap-race (wrap backward)
    rm.navigateGame(room.code, 'p1', 'left');
    expect(rm.getRoom(room.code)?.selectedGame).toBe('tap-race');

    // Non-host cannot navigate
    expect(rm.navigateGame(room.code, 'p2', 'up')).toBe(false);
    expect(rm.getRoom(room.code)?.selectedGame).toBe('tap-race');
  });

  it('navigateGame rejects invalid direction and ignores outside lobby', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');
    rm.joinRoom(room.code, 'p1', 'Host');
    rm.joinRoom(room.code, 'p2', 'Tamu');

    expect(rm.navigateGame(room.code, 'p1', 'diagonal' as never)).toBe(false);
    rm.setPhase(room.code, 'playing');
    expect(rm.navigateGame(room.code, 'p1', 'right')).toBe(false);
  });

  it('assigns custom PROFILE_COLORS color on join', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');

    const p1 = rm.joinRoom(room.code, 'p1', 'Abyan', undefined, PROFILE_COLORS[0]);
    expect(p1.ok).toBe(true);
    if (!p1.ok) return;
    expect(p1.player.color).toBe(PROFILE_COLORS[0]);

    // Backward-compatible 3-arg call still works and auto-assigns PLAYER_COLORS
    const p2 = rm.joinRoom(room.code, 'p2', 'Rara');
    expect(p2.ok).toBe(true);
    if (!p2.ok) return;
    expect(PLAYER_COLORS).toContain(p2.player.color);
  });

  it('addBot adds a bot with isBot/isHost flags, advances lobbyStage, and respects MAX_PLAYERS', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');
    expect(room.lobbyStage).toBe('station');

    const res = rm.addBot(room.code);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.bot.isBot).toBe(true);
    expect(res.bot.isHost).toBe(false);
    expect(res.bot.avatar).toBe('🤖');
    expect(res.bot.name.startsWith('CPU')).toBe(true);
    expect(room.players).toHaveLength(1);
    expect(room.lobbyStage).toBe('crew');

    for (let i = 0; i < MAX_PLAYERS - 1; i++) {
      rm.addBot(room.code);
    }
    expect(rm.getRoom(room.code)!.players).toHaveLength(MAX_PLAYERS);

    const overflow = rm.addBot(room.code);
    expect(overflow.ok).toBe(false);
    if (!overflow.ok) {
      expect(overflow.error.toLowerCase()).toContain('penuh');
    }
  });

  it('first human joining after bots are added becomes isHost; bots never gain host on removal', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');

    rm.addBot(room.code);
    const bot = rm.getRoom(room.code)!.players[0];
    expect(bot.isBot).toBe(true);
    expect(bot.isHost).toBe(false);

    const joinRes = rm.joinRoom(room.code, 'human-1', 'Budi');
    expect(joinRes.ok).toBe(true);
    if (!joinRes.ok) return;
    expect(joinRes.player.isHost).toBe(true);
    expect(joinRes.player.isBot).toBeUndefined();

    const removed = rm.removeBot(room.code);
    expect(removed).toBeDefined();
    if (!removed) return;
    const humanStillThere = removed.players.find((p) => p.id === 'human-1');
    expect(humanStillThere).toBeDefined();
    expect(humanStillThere!.isHost).toBe(true);
    expect(removed.players.find((p) => p.id === bot.id)).toBeUndefined();
    expect(removed.players.find((p) => p.isBot)).toBeUndefined();
  });

  it('removeBot targets specific bot by id and never removes a human', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');
    const bot1 = rm.addBot(room.code);
    expect(bot1.ok).toBe(true);
    const bot2 = rm.addBot(room.code);
    expect(bot2.ok).toBe(true);

    const target = bot2.ok ? bot2.bot : null;
    const updated = rm.removeBot(room.code, target!.id);
    expect(updated).toBeDefined();
    if (!updated) return;
    expect(updated.players.find((p) => p.id === target!.id)).toBeUndefined();
    expect(updated.players.find((p) => p.id === (bot1.ok ? bot1.bot.id : ''))).toBeDefined();

    // Removing a human player id should not remove them
    rm.joinRoom(room.code, 'human-x', 'Kiky');
    const after = rm.removeBot(room.code, 'human-x');
    if (after) {
      expect(after.players.find((p) => p.id === 'human-x')).toBeDefined();
    }
  });

  it('host transfer skips bots when a human host leaves', () => {
    const rm = new RoomManager();
    const room = rm.createRoom('screen-1');
    rm.addBot(room.code);

    const joinRes = rm.joinRoom(room.code, 'host-1', 'Host');
    expect(joinRes.ok).toBe(true);
    if (!joinRes.ok) return;
    expect(joinRes.player.isHost).toBe(true);

    const joinRes2 = rm.joinRoom(room.code, 'host-2', 'Host2');
    expect(joinRes2.ok).toBe(true);

    const left = rm.leaveSocket('host-1');
    expect(left.roomClosed).toBe(false);
    if (left.removedPlayer) {
      expect(left.removedPlayer.isHost).toBe(true);
    }
    const updated = rm.getRoom(room.code)!;
    expect(updated.players.find((p) => p.id === 'host-2')?.isHost).toBe(true);
    expect(updated.players.find((p) => p.isBot)?.isHost).not.toBe(true);
  });
});
