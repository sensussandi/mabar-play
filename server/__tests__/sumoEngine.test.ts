import { describe, expect, it } from 'vitest';
import type { Player } from '../../shared/types';
import { SumoEngine } from '../games/sumoEngine';

function makePlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Pemain ${i + 1}`,
    avatar: '🦊',
    color: '#FF4D6D',
    score: 0,
    isHost: i === 0,
    joinedAt: i + 1,
  }));
}

describe('SumoEngine', () => {
  it('spawns players evenly spaced inside the circular arena', () => {
    const engine = new SumoEngine(makePlayers(4));
    const state = engine.getState();

    expect(state.arenaRadius).toBe(260);
    expect(state.minRadius).toBe(90);
    expect(state.playerRadius).toBe(24);
    expect(state.players).toHaveLength(4);

    for (const p of state.players) {
      const dist = Math.hypot(p.x, p.y);
      expect(dist).toBeGreaterThan(50);
      expect(dist).toBeLessThan(state.arenaRadius - state.playerRadius);
      expect(p.alive).toBe(true);
    }

    // Opposite players (0 and 2) should be roughly diametrically opposed
    const [p0, , p2] = state.players;
    expect(Math.hypot(p0.x + p2.x, p0.y + p2.y)).toBeLessThan(1e-6);
  });

  it('sanitizes NaN/Infinity inputs and clamps magnitude > 1 to unit length', () => {
    const engine = new SumoEngine(makePlayers(2));
    engine.setInput('p1', Number.NaN, Number.POSITIVE_INFINITY);
    engine.tick(0.1);
    const afterInvalid = engine.getState().players.find((p) => p.id === 'p1')!;
    expect(Number.isFinite(afterInvalid.x)).toBe(true);
    expect(Number.isFinite(afterInvalid.y)).toBe(true);
    expect(afterInvalid.vx).toBe(0);
    expect(afterInvalid.vy).toBe(0);

    // Compare clamped (10, 10) against exact unit vector (1/sqrt(2), 1/sqrt(2))
    const eClamped = new SumoEngine(makePlayers(2));
    const eUnit = new SumoEngine(makePlayers(2));
    eClamped.setInput('p1', 10, 10);
    eUnit.setInput('p1', Math.SQRT1_2, Math.SQRT1_2);

    eClamped.tick(0.05);
    eUnit.tick(0.05);

    const pClamped = eClamped.getState().players[0];
    const pUnit = eUnit.getState().players[0];
    expect(pClamped.vx).toBeCloseTo(pUnit.vx, 5);
    expect(pClamped.vy).toBeCloseTo(pUnit.vy, 5);
  });

  it('accelerates players on input and applies elastic knockback with bump event on collision', () => {
    const engine = new SumoEngine(makePlayers(2));
    // With 2 players spawned at angle 0 (x > 0) and pi (x < 0), steer them straight into each other
    engine.setInput('p1', -1, 0);
    engine.setInput('p2', 1, 0);

    let bumped = false;
    for (let i = 0; i < 60; i++) {
      const res = engine.tick(1 / 30);
      if (res.events.includes('bump')) {
        bumped = true;
        break;
      }
    }

    expect(bumped).toBe(true);
    const [p1, p2] = engine.getState().players;
    // After head-on collision, p1 should rebound toward +x and p2 toward -x
    expect(p1.vx).toBeGreaterThan(0);
    expect(p2.vx).toBeLessThan(0);
  });

  it('shrinks arena after grace period, eliminates fallen players, and finishes with awards', () => {
    const engine = new SumoEngine(makePlayers(3));

    // Advance 6 seconds idle to confirm arena shrinks after grace period
    for (let i = 0; i < 120; i++) {
      engine.tick(1 / 20);
    }
    const shrunkRadius = engine.getState().arenaRadius;
    expect(shrunkRadius).toBeLessThan(engine.getState().initialRadius);
    expect(shrunkRadius).toBeGreaterThanOrEqual(engine.getState().minRadius);

    // Drive p1 straight out of the ring while others stay still
    const p1Start = engine.getState().players[0];
    const dirX = p1Start.x / Math.hypot(p1Start.x, p1Start.y);
    const dirY = p1Start.y / Math.hypot(p1Start.x, p1Start.y);
    engine.setInput('p1', dirX, dirY);

    let sawFall = false;
    let finalTick: ReturnType<SumoEngine['tick']> | undefined;

    for (let i = 0; i < 400; i++) {
      const tickRes = engine.tick(1 / 20);
      if (tickRes.events.includes('fall')) sawFall = true;

      // Also push p2 out after p1 falls so round ends cleanly
      if (!tickRes.state.players[0].alive && tickRes.state.players[1].alive) {
        const p2 = tickRes.state.players[1];
        const d = Math.hypot(p2.x, p2.y) || 1;
        engine.setInput('p2', p2.x / d, p2.y / d);
      }

      if (tickRes.finished) {
        finalTick = tickRes;
        break;
      }
    }

    expect(sawFall).toBe(true);
    expect(finalTick?.finished).toBe(true);
    expect(finalTick?.result).toBeDefined();

    const standings = finalTick!.result!.standings;
    expect(standings[0].playerId).toBe('p3');
    expect(standings[0].rank).toBe(1);
    expect(standings[0].pointsEarned).toBe(100);
    expect(standings[1].playerId).toBe('p2');
    expect(standings[1].pointsEarned).toBe(60);
    expect(standings[2].playerId).toBe('p1');
    expect(standings[2].pointsEarned).toBe(30);
    expect(finalTick!.result!.deltas).toEqual({ p3: 100, p2: 60, p1: 30 });
  });

  it('marks disconnected player dead and finishes immediately on next tick if <= 1 survivor remains', () => {
    const engine = new SumoEngine(makePlayers(2));
    engine.removePlayer('p2');

    const res = engine.tick(1 / 30);
    expect(res.finished).toBe(true);
    expect(res.result?.standings[0].playerId).toBe('p1');
    expect(res.result?.standings[0].pointsEarned).toBe(100);
    expect(res.state.players.find((p) => p.id === 'p2')?.alive).toBe(false);
  });
});
