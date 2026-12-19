import { describe, expect, it } from 'vitest';
import {
  AVATARS,
  GAME_CATALOG,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MIN_PLAYERS,
  PLAYER_COLORS,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
} from '../constants';

describe('shared constants', () => {
  it('defines unambiguous 4-character room code alphabet without I, O, 0, 1', () => {
    expect(ROOM_CODE_LENGTH).toBe(4);
    expect(ROOM_CODE_ALPHABET).toBe('ABCDEFGHJKLMNPQRSTUVWXYZ');
    expect(ROOM_CODE_ALPHABET).not.toMatch(/[IO01]/);
    expect(new Set(ROOM_CODE_ALPHABET.split('')).size).toBe(ROOM_CODE_ALPHABET.length);
  });

  it('defines player limits and name constraints', () => {
    expect(MIN_PLAYERS).toBe(2);
    expect(MAX_PLAYERS).toBe(8);
    expect(MAX_NAME_LENGTH).toBe(16);
  });

  it('provides at least 8 avatars and 8 distinct player colors', () => {
    expect(AVATARS.length).toBeGreaterThanOrEqual(8);
    expect(PLAYER_COLORS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(PLAYER_COLORS).size).toBe(PLAYER_COLORS.length);
  });

  it('defines the 3 built-in party games with Indonesian metadata', () => {
    const ids = GAME_CATALOG.map((g) => g.id);
    expect(ids).toEqual(['sumo', 'quiz', 'tap-race']);

    for (const game of GAME_CATALOG) {
      expect(game.title.length).toBeGreaterThan(0);
      expect(game.description.length).toBeGreaterThan(10);
      expect(game.controlsHint.length).toBeGreaterThan(5);
      expect(game.minPlayers).toBe(MIN_PLAYERS);
      expect(game.maxPlayers).toBe(MAX_PLAYERS);
    }

    const quiz = GAME_CATALOG.find((g) => g.id === 'quiz');
    const tapRace = GAME_CATALOG.find((g) => g.id === 'tap-race');
    expect(quiz?.title).toBe('Kuis Kilat');
    expect(tapRace?.title).toBe('Adu Cepat');
  });
});
