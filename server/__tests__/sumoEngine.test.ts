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

  it('dash() burst velocity, 2.5s cooldown, and amplified knockback', () => {
    const engine = new SumoEngine(makePlayers(2));
    const before = engine.getState().players.find((p) => p.id === 'p1')!;
    expect(before.vx).toBe(0);
    expect(before.dashActiveLeft).toBe(0);

    expect(engine.dash('p1')).toBe(true);
    const afterDash = engine.getState().players.find((p) => p.id === 'p1')!;
    expect(afterDash.vx).toBeCloseTo(-420, 5); // inward toward center-left
    expect(afterDash.dashActiveLeft).toBeCloseTo(0.22, 5);
    expect(afterDash.dashCooldownLeft).toBeCloseTo(2.5, 5);

    // Cooldown prevents immediate re-dash
    expect(engine.dash('p1')).toBe(false);

    // After 0.5s the dash window is over, cooldown counting down
    for (let i = 0; i < 5; i++) engine.tick(0.1);
    const mid = engine.getState().players.find((p) => p.id === 'p1')!;
    expect(mid.dashCooldownLeft).toBeCloseTo(2.0, 2);
    expect(mid.dashActiveLeft).toBe(0);

    // Amplified knockback: dash p1 into p2 and compare to normal bump
    const normal = new SumoEngine(makePlayers(2));
    normal.setInput('p1', -1, 0);
    normal.setInput('p2', 1, 0);
    let normalP2VxAfterBump = 0;
    for (let i = 0; i < 60; i++) {
      const res = normal.tick(1 / 30);
      if (res.events.includes('bump')) {
        normalP2VxAfterBump = normal.getState().players[1].vx;
        break;
      }
    }
    expect(normalP2VxAfterBump).toBeLessThan(0); // pushed left

    const boosted = new SumoEngine(makePlayers(2));
    boosted.setInput('p1', -1, 0);
    boosted.setInput('p2', 1, 0);
    // Dash toward center-left so p1 is in active dash window at impact
    boosted.dash('p1');
    let boostedP2VxAfterBump = 0;
    for (let i = 0; i < 60; i++) {
      const res = boosted.tick(1 / 30);
      if (res.events.includes('bump')) {
        boostedP2VxAfterBump = boosted.getState().players[1].vx;
        break;
      }
    }
    expect(boostedP2VxAfterBump).toBeLessThan(0);
    // Dash knockback should be stronger than normal (more negative vx)
    expect(Math.abs(boostedP2VxAfterBump)).toBeGreaterThan(Math.abs(normalP2VxAfterBump));
  });

  it('pushedByName attribution in eliminationLog when knocked out', () => {
    const engine = new SumoEngine(makePlayers(2));
    // p1 at right (x>0), p2 at left (x<0). Push p1 left into p2, p2 should get knocked out leftward.
    engine.setInput('p1', -1, 0);
    engine.setInput('p2', 1, 0); // p2 resists a bit but p1 has momentum

    let sawFall = false;
    for (let i = 0; i < 400; i++) {
      const res = engine.tick(1 / 30);
      if (res.events.includes('fall')) {
        sawFall = true;
        break;
      }
      // After first bump, keep p1 pushing
      if (res.events.includes('bump')) {
        engine.setInput('p2', -0.2, 0); // let p2 be pushed out
      }
    }
    expect(sawFall).toBe(true);
    const log = engine.getState().eliminationLog;
    expect(log.length).toBeGreaterThan(0);
    // The player who fell should have been pushed by the other
    const fallen = log[0];
    expect(fallen.pushedByName).toBe('Pemain 1');
  });

  it('G1 title -> setMode(sudden-death) -> startCountdown() -> G2 countdown (no movement 3s) -> G3 active', () => {
    const engine = new SumoEngine(makePlayers(2), { initialSubphase: 'title' });
    const title = engine.getState();
    expect(title.subphase).toBe('title');
    expect(title.countdownLeft).toBe(0);
    expect(title.elapsed).toBe(0);
    expect(title.shrinkStartsIn).toBe(5); // default grace shown in title

    expect(engine.setMode('sudden-death')).toBe(true);
    const afterMode = engine.getState();
    expect(afterMode.mode).toBe('sudden-death');
    expect(afterMode.totalRounds).toBe(1);

    expect(engine.startCountdown()).toBe(true);
    const cd = engine.getState();
    expect(cd.subphase).toBe('countdown');
    expect(cd.countdownLeft).toBe(3);

    // No movement during countdown
    const posBefore = cd.players.map((p) => ({ x: p.x, y: p.y }));
    engine.setInput('p1', 1, 0);
    for (let i = 0; i < 30; i++) {
      engine.tick(0.1); // 3 seconds total
    }
    const active = engine.getState();
    expect(active.subphase).toBe('active');
    expect(active.countdownLeft).toBe(0);
    expect(active.elapsed).toBe(0); // elapsed starts counting at active
    // positions unchanged during countdown
    active.players.forEach((p, i) => {
      expect(p.x).toBeCloseTo(posBefore[i].x, 5);
      expect(p.y).toBeCloseTo(posBefore[i].y, 5);
    });
  });

  it('sudden-death 2x faster shrink rate and shorter grace vs classic, round metadata in RoundResult', () => {
    // Classic: grace 5s, rate 8
    const classic = new SumoEngine(makePlayers(2), { mode: 'classic', round: 1, totalRounds: 3, initialSubphase: 'active' });
    for (let i = 0; i < 50; i++) classic.tick(0.1); // 5s grace
    const classicAtGrace = classic.getState().arenaRadius;
    for (let i = 0; i < 10; i++) classic.tick(0.1); // +1s shrink
    const classicAfter1 = classic.getState().arenaRadius;
    expect(classicAtGrace - classicAfter1).toBeCloseTo(8, 0);

    // Sudden death: grace 2.5s, rate 16
    const sudden = new SumoEngine(makePlayers(2), { mode: 'sudden-death', round: 1, totalRounds: 1, initialSubphase: 'active' });
    for (let i = 0; i < 25; i++) sudden.tick(0.1); // 2.5s grace
    const suddenAtGrace = sudden.getState().arenaRadius;
    for (let i = 0; i < 10; i++) sudden.tick(0.1); // +1s shrink
    const suddenAfter1 = sudden.getState().arenaRadius;
    expect(suddenAtGrace - suddenAfter1).toBeCloseTo(16, 0);

    // Sudden death shrinks sooner (before 5s)
    const suddenEarly = new SumoEngine(makePlayers(2), { mode: 'sudden-death', initialSubphase: 'active' });
    for (let i = 0; i < 30; i++) suddenEarly.tick(0.1); // 3s
    expect(suddenEarly.getState().arenaRadius).toBeLessThan(260);

    // Round metadata in result
    sudden.removePlayer('p2');
    const res = sudden.tick(0.1);
    expect(res.finished).toBe(true);
    expect(res.result?.mode).toBe('sudden-death');
    expect(res.result?.round).toBe(1);
    expect(res.result?.totalRounds).toBe(1);
  });

  it('Charge Dash scaling & movement slowdown: holding charge slows movement to ~45%, reaches 1.0 in 1.0s, full charge release is faster and costs more stamina than tap', () => {
    const e = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    // measure baseline movement
    const base = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    base.setInput('p1', 1, 0);
    for (let i = 0; i < 10; i++) base.tick(0.1);
    const baseX = base.getState().players[0].x;

    // charging slows movement
    e.startCharge('p1');
    e.setInput('p1', 1, 0);
    for (let i = 0; i < 10; i++) e.tick(0.1); // 1s
    const chargedP = e.getState().players[0];
    expect(chargedP.chargeLevel).toBeCloseTo(1, 1);
    expect(chargedP.x).toBeLessThan(baseX * 0.7); // slowed ~45%

    // release full charge
    expect(e.releaseCharge('p1')).toBe(true);
    const after = e.getState().players[0];
    const fullSpeed = Math.hypot(after.vx, after.vy);
    expect(fullSpeed).toBeGreaterThan(900); // 420 * 2.2
    expect(after.stamina).toBe(60); // 100 - 40

    // tap dash comparison
    const tap = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    tap.startCharge('p1');
    tap.releaseCharge('p1'); // immediate tap
    const tapP = tap.getState().players[0];
    const tapSpeed = Math.hypot(tapP.vx, tapP.vy);
    expect(tapSpeed).toBeLessThan(fullSpeed);
    expect(tapP.stamina).toBe(75); // 100 - 25
  });

  it('Perfect Counter reflection + stun: guard window 0.28s, attacker rebounds, stunned, defender no knockback, counter event', () => {
    const e = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    (e as any).players[0].x = 20;
    (e as any).players[0].y = 0;
    (e as any).players[1].x = -20;
    (e as any).players[1].y = 0;
    (e as any).players[0].vx = 0;
    (e as any).players[1].vx = 0;

    expect(e.setGuard('p2', true)).toBe(true);
    expect(e.getState().players[1].perfectCounterLeft).toBeCloseTo(0.28, 2);

    // p1 dashes into guarding p2
    e.setInput('p1', -1, 0);
    expect(e.dash('p1')).toBe(true);
    let sawCounter = false;
    for (let i = 0; i < 20; i++) {
      const r = e.tick(1 / 60);
      if (r.events.includes('counter')) sawCounter = true;
    }
    expect(sawCounter).toBe(true);
    const p1 = e.getState().players.find((p) => p.id === 'p1')!;
    const p2 = e.getState().players.find((p) => p.id === 'p2')!;
    expect(p1.stunLeft).toBeGreaterThan(0);
    expect(p1.vx).toBeGreaterThan(0); // rebounded backward (to right)
    expect(Math.abs(p2.vx)).toBeLessThan(10); // defender stood solid
  });

  it('Regular Guard knockback reduction after 0.28s: guarded hit ~70% less knockback than unguarded', () => {
    const guarded = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    (guarded as any).players[0].x = 20;
    (guarded as any).players[0].y = 0;
    (guarded as any).players[1].x = -20;
    (guarded as any).players[1].y = 0;
    guarded.setGuard('p2', true);
    guarded.tick(0.3); // expire perfect counter window
    expect(guarded.getState().players[1].perfectCounterLeft).toBe(0);
    guarded.setInput('p1', -1, 0);
    guarded.dash('p1');
    for (let i = 0; i < 20; i++) guarded.tick(1 / 60);
    const guardedV = Math.abs(guarded.getState().players[1].vx);

    const unguarded = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    (unguarded as any).players[0].x = 20;
    (unguarded as any).players[0].y = 0;
    (unguarded as any).players[1].x = -20;
    (unguarded as any).players[1].y = 0;
    unguarded.setInput('p1', -1, 0);
    unguarded.dash('p1');
    for (let i = 0; i < 20; i++) unguarded.tick(1 / 60);
    const unguardedV = Math.abs(unguarded.getState().players[1].vx);

    expect(guardedV).toBeLessThan(unguardedV * 0.6);
  });

  it('Stamina drain & Exhaustion: drains to 0 triggers 1.5s exhausted, blocks actions, 1.4x incoming knockback, regenerates idle', () => {
    const e = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    // drain stamina manually by repeated dashes/cost simulation
    const p = (e as any).players[0];
    p.stamina = 10;
    e.startCharge('p1');
    e.releaseCharge('p1'); // costs 25 -> drains to 0
    const after = e.getState().players[0];
    expect(after.stamina).toBe(0);
    expect(after.exhaustedLeft).toBe(1.5);
    expect(e.startCharge('p1')).toBe(false);
    expect(e.setGuard('p1', true)).toBe(false);
    expect(e.dash('p1')).toBe(false);

    // 1.4x knockback when exhausted
    const ex = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    (ex as any).players[0].x = 20;
    (ex as any).players[0].y = 0;
    (ex as any).players[1].x = -20;
    (ex as any).players[1].y = 0;
    (ex as any).players[1].exhaustedLeft = 1.0;
    (ex as any).players[1].stamina = 0;
    ex.setInput('p1', -1, 0);
    ex.dash('p1');
    for (let i = 0; i < 20; i++) ex.tick(1 / 60);
    const exV = Math.abs(ex.getState().players[1].vx);

    const fresh = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    (fresh as any).players[0].x = 20;
    (fresh as any).players[0].y = 0;
    (fresh as any).players[1].x = -20;
    (fresh as any).players[1].y = 0;
    fresh.setInput('p1', -1, 0);
    fresh.dash('p1');
    for (let i = 0; i < 20; i++) fresh.tick(1 / 60);
    const freshV = Math.abs(fresh.getState().players[1].vx);
    expect(exV).toBeGreaterThan(freshV);

    // regen after exhaustion expires
    for (let i = 0; i < 20; i++) e.tick(0.1); // 2s
    const regen = e.getState().players[0];
    expect(regen.exhaustedLeft).toBe(0);
    expect(regen.stamina).toBeGreaterThan(30);
  });

  it('Clash detection: two dashing players rebound evenly, emit clash, hitstopMs 70 and screenShake 1.0', () => {
    const e = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    (e as any).players[0].x = 30;
    (e as any).players[0].y = 0;
    (e as any).players[1].x = -30;
    (e as any).players[1].y = 0;
    e.setInput('p1', -1, 0);
    e.setInput('p2', 1, 0);
    expect(e.dash('p1')).toBe(true);
    expect(e.dash('p2')).toBe(true);
    let sawClash = false;
    let clashState: any = null;
    for (let i = 0; i < 30; i++) {
      const r = e.tick(1 / 60);
      if (r.events.includes('clash')) {
        sawClash = true;
        clashState = r.state;
        break;
      }
    }
    expect(sawClash).toBe(true);
    expect(clashState.hitstopMs).toBe(70);
    expect(clashState.screenShake).toBe(1);
    // rebounded apart at clash moment (input stops so rebound isn't braked)
    expect(clashState.players[0].vx).toBeGreaterThan(50);
    expect(clashState.players[1].vx).toBeLessThan(-50);
  });

  it('KO Attribution (+25 pts): knocking opponent out within 4s increments killer.kos, logs koBonus 25, adds +25 to results', () => {
    const e = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    // put p2 near edge, p1 hits p2 out
    (e as any).players[0].x = 200;
    (e as any).players[0].y = 0;
    (e as any).players[1].x = 240;
    (e as any).players[1].y = 0;
    e.setInput('p1', 1, 0);
    e.dash('p1');
    let result: any;
    for (let i = 0; i < 120; i++) {
      const r = e.tick(1 / 60);
      if (r.finished) {
        result = r.result;
        break;
      }
    }
    expect(result).toBeDefined();
    const p1Standing = result.standings.find((s: any) => s.playerId === 'p1');
    const p2Log = e.getState().eliminationLog.find((l: any) => l.playerId === 'p2');
    expect(p1Standing.kos).toBe(1);
    expect(p1Standing.pointsEarned).toBe(125); // 100 + 25
    expect(p2Log?.pushedByName).toBe('Pemain 1');
    expect(p2Log?.koBonus).toBe(25);
    expect(result.deltas.p1).toBe(125);
  });

  it('Power-Ups (giant & shiko): giant gives 5s buff with heavier mass & stronger knockback; shiko blasts nearby within 160 and emits shiko', () => {
    // Giant
    const g = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    (g as any).players[0].x = 0;
    (g as any).players[0].y = 0;
    (g as any).spawnPowerUp('giant', 0, 0);
    g.tick(0.016);
    expect(g.getState().players[0].giantLeft).toBeGreaterThan(4.9);
    expect(g.getState().powerUps).toHaveLength(0); // picked up

    // giant heavier: compare knockback received
    const heavy = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    (heavy as any).players[0].x = 20;
    (heavy as any).players[0].y = 0;
    (heavy as any).players[0].giantLeft = 5;
    (heavy as any).players[1].x = -20;
    (heavy as any).players[1].y = 0;
    heavy.setInput('p2', 1, 0);
    heavy.dash('p2');
    for (let i = 0; i < 20; i++) heavy.tick(1 / 60);
    const heavyV = Math.abs(heavy.getState().players[0].vx);

    const light = new SumoEngine(makePlayers(2), { initialSubphase: 'active' });
    (light as any).players[0].x = 20;
    (light as any).players[0].y = 0;
    (light as any).players[1].x = -20;
    (light as any).players[1].y = 0;
    light.setInput('p2', 1, 0);
    light.dash('p2');
    for (let i = 0; i < 20; i++) light.tick(1 / 60);
    const lightV = Math.abs(light.getState().players[0].vx);
    expect(heavyV).toBeLessThan(lightV); // heavier => less knockback

    // Shiko
    const s = new SumoEngine(makePlayers(3), { initialSubphase: 'active' });
    (s as any).players[0].x = 0;
    (s as any).players[0].y = 0;
    (s as any).players[1].x = 80;
    (s as any).players[1].y = 0; // within 160
    (s as any).players[2].x = 200;
    (s as any).players[2].y = 0; // outside 160
    (s as any).spawnPowerUp('shiko', 0, 0);
    let sawShiko = false;
    for (let i = 0; i < 5; i++) {
      const r = s.tick(0.016);
      if (r.events.includes('shiko')) sawShiko = true;
    }
    expect(sawShiko).toBe(true);
    expect(s.getState().players[1].vx).toBeGreaterThan(50); // blasted away
    expect(s.getState().players[2].vx).toBe(0); // unaffected
  });
});