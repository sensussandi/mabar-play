import { describe, expect, it } from 'vitest';
import type { Player } from '../../shared/types';
import { TapRaceEngine } from '../games/tapRaceEngine';

function makePlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Pemain ${i + 1}`,
    avatar: '🤖',
    color: '#06D6A0',
    score: 0,
    isHost: i === 0,
    joinedAt: i + 1,
  }));
}

describe('TapRaceEngine', () => {
  it('advances progress and increments taps on valid tap', () => {
    const engine = new TapRaceEngine(makePlayers(2));
    expect(engine.tap('p1', 1000)).toBe(true);
    expect(engine.tap('p1', 1060)).toBe(true);

    const p1 = engine.getState().players.find((p) => p.id === 'p1')!;
    expect(p1.taps).toBe(2);
    expect(p1.progress).toBeGreaterThan(0);
    expect(p1.progress).toBeLessThan(100);
  });

  it('throttles taps faster than 50ms and enforces +10 boost with 4s cooldown', () => {
    const engine = new TapRaceEngine(makePlayers(2));

    expect(engine.tap('p1', 1000)).toBe(true);
    // 20ms later -> throttled
    expect(engine.tap('p1', 1020)).toBe(false);
    // 50ms later -> allowed
    expect(engine.tap('p1', 1050)).toBe(true);
    expect(engine.getState().players[0].taps).toBe(2);

    const beforeBoost = engine.getState().players[0].progress;
    expect(engine.boost('p1', 2000)).toBe(true);
    expect(engine.getState().players[0].progress).toBeCloseTo(beforeBoost + 10, 5);

    // Within 4s cooldown -> rejected
    expect(engine.boost('p1', 3500)).toBe(false);
    expect(engine.boost('p1', 5999)).toBe(false);

    // After 4s cooldown -> allowed again
    expect(engine.boost('p1', 6000)).toBe(true);
    expect(engine.getState().players[0].progress).toBeCloseTo(beforeBoost + 20, 5);
  });

  it('records finish order and ends race 3s after first finisher or when all finish', () => {
    const engine = new TapRaceEngine(makePlayers(2));
    let t = 1000;

    // Drive p1 to finish line
    while (engine.getState().players[0].progress < 100) {
      engine.tap('p1', t);
      t += 60;
    }

    const afterP1 = engine.tick(0.1, t);
    expect(afterP1.finished).toBe(false);
    expect(afterP1.state.players[0].finishRank).toBe(1);
    expect(afterP1.state.players[0].progress).toBe(100);

    // After 3 seconds grace window, race finishes even if p2 has not crossed
    const ended = engine.tick(3.0, t + 3000);
    expect(ended.finished).toBe(true);
    expect(ended.result?.standings[0].playerId).toBe('p1');
    expect(ended.result?.standings[0].rank).toBe(1);
    expect(ended.result?.standings[0].pointsEarned).toBe(100);
    expect(ended.result?.standings[1].playerId).toBe('p2');
    expect(ended.result?.standings[1].rank).toBe(2);
  });

  it('ends race when maxDuration expires', () => {
    const engine = new TapRaceEngine(makePlayers(2), { maxDuration: 5 });
    engine.tap('p2', 1000);
    engine.tap('p2', 1100);

    const res = engine.tick(5.1, 6100);
    expect(res.finished).toBe(true);
    expect(res.result?.standings[0].playerId).toBe('p2');
  });

  it('finishes immediately when disconnected player leaves only finished active players', () => {
    const engine = new TapRaceEngine(makePlayers(2));
    let t = 1000;

    while (engine.getState().players[0].progress < 100) {
      engine.tap('p1', t);
      t += 60;
    }

    // p2 disconnects before finishing
    engine.removePlayer('p2');

    const res = engine.tick(0.1, t + 100);
    expect(res.finished).toBe(true);
    expect(res.result?.standings[0].playerId).toBe('p1');
  });
});
