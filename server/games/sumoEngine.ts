import type { Player, RoundResult, RoundStanding, SumoEliminationEntry, SumoMode, SumoPlayerState, SumoState, SumoSubphase, SumoPowerUp, SumoEffectEvent, SumoPowerUpType } from '../../shared/types';

const INITIAL_ARENA_RADIUS = 260;
const MIN_ARENA_RADIUS = 90;
const PLAYER_RADIUS = 24;
const SPAWN_RING_RADIUS = 130;
const DEFAULT_SHRINK_GRACE_SECONDS = 5;
const DEFAULT_SHRINK_RATE_PX_PER_SEC = 8;
const SUDDEN_DEATH_SHRINK_GRACE_SECONDS = 2.5;
const SUDDEN_DEATH_SHRINK_RATE_PX_PER_SEC = 16;
const ACCELERATION = 680;
const DAMPING = 2.4;
const MAX_SPEED = 440;
const DASH_MAX_SPEED = MAX_SPEED * 1.45;
const KNOCKBACK_MULTIPLIER = 1.65;
const DASH_KNOCKBACK_MULTIPLIER = 2.15;
const MIN_BUMP_SPEED = 110;
const MIN_DASH_IMPULSE = 180;
const DASH_IMPULSE = 420;
const DASH_COOLDOWN_SECONDS = 2.5;
const DASH_ACTIVE_SECONDS = 0.22;
const FACING_INPUT_THRESHOLD = 0.1;
const FACING_SPEED_THRESHOLD = 25;
const LAST_HIT_WINDOW_SECONDS = 4.0;
const MAX_PHYSICS_SPEED = 1150;

interface InputVec { dx: number; dy: number; }

export interface SumoEngineOptions { mode?: SumoMode; round?: number; totalRounds?: number; initialSubphase?: SumoSubphase; powerUpIntervalSeconds?: number; }

export class SumoEngine {
  private arenaRadius = INITIAL_ARENA_RADIUS;
  private elapsed = 0;
  private finished = false;
  private finalResult?: RoundResult;
  private readonly players: SumoPlayerState[] = [];
  private readonly inputs = new Map<string, InputVec>();
  private readonly eliminationOrder: string[] = [];
  private readonly eliminationLog: SumoEliminationEntry[] = [];
  private powerUps: SumoPowerUp[] = [];
  private hitstopMs = 0;
  private screenShake = 0;
  private effects: SumoEffectEvent[] = [];
  private subphase: SumoSubphase;
  private mode: SumoMode;
  private readonly round: number;
  private totalRounds: number;
  private countdownLeft = 0;
  private readonly lastHitAt = new Map<string, number>();
  private readonly powerUpInterval: number;
  private nextPowerUpAt: number;
  private powerUpToggle: SumoPowerUpType = 'giant';
  private nextEffectId = 1;

  constructor(players: Player[], options?: SumoEngineOptions) {
    const count = Math.max(players.length, 1);
    const spawnDist = count === 1 ? 0 : SPAWN_RING_RADIUS;
    this.mode = options?.mode ?? 'classic';
    this.round = options?.round ?? 1;
    this.totalRounds = options?.totalRounds ?? 3;
    this.subphase = options?.initialSubphase ?? 'active';
    this.powerUpInterval = options?.powerUpIntervalSeconds ?? 10;
    this.nextPowerUpAt = this.powerUpInterval;
    players.forEach((p, idx) => {
      const angle = (idx / count) * Math.PI * 2;
      this.players.push({
        id: p.id, name: p.name, avatar: p.avatar, color: p.color, x: Math.cos(angle) * spawnDist, y: Math.sin(angle) * spawnDist, vx: 0, vy: 0, alive: true, eliminatedAt: null, dashCooldownLeft: 0, dashActiveLeft: 0, facingAngle: Math.atan2(-Math.sin(angle) * spawnDist, -Math.cos(angle) * spawnDist), lastHitBy: null,
        stamina: 100, exhaustedLeft: 0, charging: false, chargeLevel: 0, dashPower: 1, guarding: false, perfectCounterLeft: 0, stunLeft: 0, giantLeft: 0, kos: 0
      });
      this.inputs.set(p.id, { dx: 0, dy: 0 });
    });
  }

  private get shrinkGrace(): number { return this.mode === 'sudden-death' ? SUDDEN_DEATH_SHRINK_GRACE_SECONDS : DEFAULT_SHRINK_GRACE_SECONDS; }
  private get shrinkRate(): number { return this.mode === 'sudden-death' ? SUDDEN_DEATH_SHRINK_RATE_PX_PER_SEC : DEFAULT_SHRINK_RATE_PX_PER_SEC; }
  setMode(mode: SumoMode): boolean { if (this.subphase !== 'title') return false; this.mode = mode; this.totalRounds = mode === 'sudden-death' ? 1 : 3; return true; }
  startCountdown(): boolean { if (this.subphase !== 'title') return false; this.subphase = 'countdown'; this.countdownLeft = 3.0; return true; }

  startCharge(playerId: string): boolean {
    const player = this.players.find(p => p.id === playerId);
    if (!player || this.subphase !== 'active' || this.finished || !player.alive || player.dashCooldownLeft > 0 || player.exhaustedLeft > 0 || player.stunLeft > 0 || player.guarding) return false;
    player.charging = true; player.chargeLevel = 0; return true;
  }
  releaseCharge(playerId: string): boolean {
    const player = this.players.find(p => p.id === playerId);
    if (!player || !player.charging || this.subphase !== 'active' || this.finished || !player.alive || player.exhaustedLeft > 0 || player.stunLeft > 0) return false;
    const power = 1.0 + player.chargeLevel * 1.2;
    const staminaCost = 25 + Math.round(player.chargeLevel * 15);
    player.charging = false; player.chargeLevel = 0;
    const input = this.inputs.get(playerId) ?? { dx: 0, dy: 0 };
    const inputMag = Math.hypot(input.dx, input.dy);
    const dirX = inputMag > FACING_INPUT_THRESHOLD ? input.dx / inputMag : Math.cos(player.facingAngle);
    const dirY = inputMag > FACING_INPUT_THRESHOLD ? input.dy / inputMag : Math.sin(player.facingAngle);
    player.vx += dirX * DASH_IMPULSE * power; player.vy += dirY * DASH_IMPULSE * power;
    player.dashActiveLeft = 0.22 + (power - 1) * 0.08; player.dashPower = power; player.dashCooldownLeft = 2.5;
    this.drainStamina(player, staminaCost); return true;
  }
  setGuard(playerId: string, active: boolean): boolean {
    const player = this.players.find(p => p.id === playerId);
    if (!player || this.subphase !== 'active' || this.finished || !player.alive) return false;
    if (!active) { player.guarding = false; player.perfectCounterLeft = 0; return true; }
    if (player.exhaustedLeft > 0 || player.stunLeft > 0) return false;
    player.charging = false; player.chargeLevel = 0;
    if (!player.guarding) { player.guarding = true; player.perfectCounterLeft = 0.28; }
    return true;
  }
  dash(playerId: string): boolean {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || this.subphase !== 'active' || this.finished || !player.alive || player.dashCooldownLeft > 0 || player.exhaustedLeft > 0 || player.stunLeft > 0) return false;
    const input = this.inputs.get(playerId) ?? { dx: 0, dy: 0 };
    const inputMag = Math.hypot(input.dx, input.dy);
    const dirX = inputMag > FACING_INPUT_THRESHOLD ? input.dx / inputMag : Math.cos(player.facingAngle);
    const dirY = inputMag > FACING_INPUT_THRESHOLD ? input.dy / inputMag : Math.sin(player.facingAngle);
    player.vx += dirX * DASH_IMPULSE; player.vy += dirY * DASH_IMPULSE;
    player.dashActiveLeft = DASH_ACTIVE_SECONDS; player.dashPower = 1.0; player.dashCooldownLeft = DASH_COOLDOWN_SECONDS;
    this.drainStamina(player, 25); return true;
  }
  private drainStamina(player: SumoPlayerState, amount: number): void {
    player.stamina = Math.max(0, player.stamina - amount);
    if (player.stamina <= 0) { player.exhaustedLeft = 1.5; player.charging = false; player.chargeLevel = 0; player.guarding = false; player.perfectCounterLeft = 0; }
  }
  setInput(playerId: string, dx: number, dy: number): void {
    if (!this.inputs.has(playerId)) return;
    const safeX = typeof dx === 'number' && Number.isFinite(dx) ? dx : 0;
    const safeY = typeof dy === 'number' && Number.isFinite(dy) ? dy : 0;
    const mag = Math.hypot(safeX, safeY);
    this.inputs.set(playerId, mag > 1 ? { dx: safeX / mag, dy: safeY / mag } : { dx: safeX, dy: safeY });
  }
  removePlayer(playerId: string): void {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || !player.alive) return;
    player.alive = false; player.vx = 0; player.vy = 0; player.dashActiveLeft = 0; player.charging = false; player.guarding = false; player.eliminatedAt = this.elapsed;
    this.inputs.set(playerId, { dx: 0, dy: 0 }); this.eliminationOrder.push(playerId);
    this.eliminationLog.push({ playerId: player.id, name: player.name, avatar: player.avatar, time: this.elapsed, pushedByName: this.attributedPusher(player) });
  }
  spawnPowerUp(type: SumoPowerUpType, x: number, y: number): void { this.powerUps.push({ id: `pu_${this.nextEffectId++}`, type, x, y, spawnedAt: this.elapsed }); }
  private addEffect(type: SumoEffectEvent['type'], x: number, y: number, text?: string): void { this.effects.push({ id: `${this.elapsed.toFixed(3)}_${this.nextEffectId++}`, type, x, y, text }); }

  tick(dtSeconds: number): { state: SumoState; finished: boolean; result?: RoundResult; events: string[] } {
    if (this.finished) return { state: this.getState(), finished: true, result: this.finalResult, events: [] };
    const dt = Math.min(Math.max(typeof dtSeconds === 'number' && Number.isFinite(dtSeconds) ? dtSeconds : 0, 0), 0.5);
    this.hitstopMs = 0; this.screenShake = 0;
    this.effects = this.effects.filter(e => (this.elapsed - parseFloat(e.id)) < 0.9);
    if (this.subphase === 'title') return { state: this.getState(), finished: false, events: [] };
    if (this.subphase === 'countdown') {
      this.countdownLeft = Math.max(0, this.countdownLeft - dt);
      if (this.countdownLeft <= 0) { this.subphase = 'active'; return { state: this.getState(), finished: false, events: ['start'] }; }
      return { state: this.getState(), finished: false, events: [] };
    }
    this.elapsed += dt;
    const events: string[] = [];
    for (const p of this.players) {
      if (!p.alive) continue;
      if (!p.charging && !p.guarding && p.stunLeft <= 0 && p.exhaustedLeft <= 0) p.stamina = Math.min(100, p.stamina + 22 * dt);
      if (p.exhaustedLeft > 0) { p.exhaustedLeft = Math.max(0, p.exhaustedLeft - dt); if (p.exhaustedLeft <= 0) { p.exhaustedLeft = 0; p.stamina = Math.max(p.stamina, 35); } }
      if (p.charging) p.chargeLevel = Math.min(1, p.chargeLevel + dt / 1.0);
      if (p.guarding) { p.perfectCounterLeft = Math.max(0, p.perfectCounterLeft - dt); this.drainStamina(p, 18 * dt); }
      if (p.stunLeft > 0) p.stunLeft = Math.max(0, p.stunLeft - dt);
      if (p.giantLeft > 0) p.giantLeft = Math.max(0, p.giantLeft - dt);
      p.dashCooldownLeft = Math.max(0, p.dashCooldownLeft - dt); p.dashActiveLeft = Math.max(0, p.dashActiveLeft - dt);
    }
    if (this.elapsed > this.shrinkGrace) this.arenaRadius = Math.max(MIN_ARENA_RADIUS, this.arenaRadius - this.shrinkRate * dt);
    if (this.elapsed >= this.nextPowerUpAt && this.powerUps.length < 2) {
      const angle = Math.random() * Math.PI * 2; const r = this.arenaRadius * (0.72 + Math.random() * 0.08);
      this.spawnPowerUp(this.powerUpToggle, Math.cos(angle) * r, Math.sin(angle) * r);
      this.powerUpToggle = this.powerUpToggle === 'giant' ? 'shiko' : 'giant'; this.nextPowerUpAt = this.elapsed + this.powerUpInterval;
    }
    const dampingFactor = Math.exp(-DAMPING * dt);
    for (const p of this.players) {
      if (!p.alive) continue;
      const input = this.inputs.get(p.id) ?? { dx: 0, dy: 0 };
      const moveScale = p.charging ? 0.35 : (p.guarding ? 0.35 : 1.0);
      const canMove = p.stunLeft <= 0 && p.exhaustedLeft <= 0;
      const dist = Math.hypot(p.x, p.y); const onRim = dist > this.arenaRadius * 0.82;
      const effectiveDamping = onRim ? Math.exp(-DAMPING * 0.55 * dt) : dampingFactor;
      const moveCap = MAX_SPEED * moveScale;
      const speedBefore = Math.hypot(p.vx, p.vy);
      // damping first: knockback/dash decelerates naturally, no hard clamp
      p.vx *= effectiveDamping; p.vy *= effectiveDamping;
      // input steering: only cap normal movement at moveCap; let knockback/dash velocity exceed it (safety ceiling MAX_PHYSICS_SPEED)
      if (canMove && (input.dx !== 0 || input.dy !== 0)) {
        const candidateX = p.vx + input.dx * ACCELERATION * dt * moveScale;
        const candidateY = p.vy + input.dy * ACCELERATION * dt * moveScale;
        if (speedBefore <= moveCap) {
          const candSpeed = Math.hypot(candidateX, candidateY);
          if (candSpeed > moveCap && candSpeed > 0) { const s = moveCap / candSpeed; p.vx += input.dx * ACCELERATION * dt * moveScale * s; p.vy += input.dy * ACCELERATION * dt * moveScale * s; }
          else { p.vx = candidateX; p.vy = candidateY; }
        } else {
          // already above moveCap (knockback/dash): allow steering/braking, clamp only to safety ceiling
          p.vx = candidateX; p.vy = candidateY;
        }
      }
      if (onRim && dist > 0) { p.vx += (p.x / dist) * 55 * dt; p.vy += (p.y / dist) * 55 * dt; }
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > MAX_PHYSICS_SPEED && speed > 0) { const s = MAX_PHYSICS_SPEED / speed; p.vx *= s; p.vy *= s; }
      const inputMag = Math.hypot(input.dx, input.dy);
      if (inputMag > FACING_INPUT_THRESHOLD) p.facingAngle = Math.atan2(input.dy, input.dx);
      else if (speed > FACING_SPEED_THRESHOLD) p.facingAngle = Math.atan2(p.vy, p.vx);
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (const p of this.players) {
      if (!p.alive) continue;
      const pR = PLAYER_RADIUS * (p.giantLeft > 0 ? 1.35 : 1.0);
      this.powerUps = this.powerUps.filter(pu => {
        if (Math.hypot(pu.x - p.x, pu.y - p.y) > pR + 18) return true;
        events.push('powerup');
        if (pu.type === 'giant') p.giantLeft = 5.0;
        else {
          for (const other of this.players) {
            if (other === p || !other.alive) continue;
            const ddx = other.x - p.x; const ddy = other.y - p.y; const dd = Math.hypot(ddx, ddy) || 1;
            if (dd <= 160) {
              const falloff = 0.65 + 0.35 * (1 - dd / 160);
              other.vx += (ddx / dd) * 340 * falloff; other.vy += (ddy / dd) * 340 * falloff;
              other.lastHitBy = p.id; this.lastHitAt.set(other.id, this.elapsed);
            }
          }
          events.push('shiko'); this.screenShake = Math.max(this.screenShake, 0.9); this.addEffect('shiko', p.x, p.y, 'SHIKO!');
        }
        return false;
      });
    }
    let hadBump = false;
    for (let i = 0; i < this.players.length; i++) {
      const a = this.players[i]; if (!a.alive) continue;
      for (let j = i + 1; j < this.players.length; j++) {
        const b = this.players[j]; if (!b.alive) continue;
        const aR = PLAYER_RADIUS * (a.giantLeft > 0 ? 1.35 : 1.0); const bR = PLAYER_RADIUS * (b.giantLeft > 0 ? 1.35 : 1.0);
        const minDist = aR + bR; let dx = b.x - a.x; let dy = b.y - a.y; let dist = Math.hypot(dx, dy);
        if (dist < minDist) {
          if (dist < 1e-6) { dx = 1; dy = 0; dist = 1; }
          const nx = dx / dist; const ny = dy / dist; const overlap = minDist - dist;
          a.x -= nx * (overlap / 2); a.y -= ny * (overlap / 2); b.x += nx * (overlap / 2); b.y += ny * (overlap / 2);
          const rvx = b.vx - a.vx; const rvy = b.vy - a.vy; const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const aD = a.dashActiveLeft > 0; const bD = b.dashActiveLeft > 0;
            const midX = (a.x + b.x) / 2; const midY = (a.y + b.y) / 2;
            if (aD && bD) {
              const rebound = Math.max(260, Math.abs(velAlongNormal) + 120, 180 * Math.max(a.dashPower, b.dashPower));
              a.vx -= nx * rebound; a.vy -= ny * rebound; b.vx += nx * rebound; b.vy += ny * rebound;
              a.dashActiveLeft = 0; b.dashActiveLeft = 0; a.lastHitBy = b.id; b.lastHitBy = a.id;
              this.lastHitAt.set(a.id, this.elapsed); this.lastHitAt.set(b.id, this.elapsed);
              events.push('clash'); this.hitstopMs = 70; this.screenShake = 1.0; this.addEffect('clash', midX, midY, 'CLASH!');
              hadBump = true; continue;
            }
            if (aD && b.guarding && b.perfectCounterLeft > 0) {
              const imp = Math.max(320, DASH_IMPULSE * a.dashPower * 1.8);
              a.vx -= nx * imp; a.vy -= ny * imp; a.stunLeft = 0.65; a.dashActiveLeft = 0; a.lastHitBy = b.id; this.lastHitAt.set(a.id, this.elapsed);
              b.stamina = Math.min(100, b.stamina + 15); events.push('counter'); this.hitstopMs = 70; this.screenShake = 0.85; this.addEffect('counter', midX, midY, 'COUNTER!');
              hadBump = true; continue;
            }
            if (bD && a.guarding && a.perfectCounterLeft > 0) {
              const imp = Math.max(320, DASH_IMPULSE * b.dashPower * 1.8);
              b.vx += nx * imp; b.vy += ny * imp; b.stunLeft = 0.65; b.dashActiveLeft = 0; b.lastHitBy = a.id; this.lastHitAt.set(b.id, this.elapsed);
              a.stamina = Math.min(100, a.stamina + 15); events.push('counter'); this.hitstopMs = 70; this.screenShake = 0.85; this.addEffect('counter', midX, midY, 'COUNTER!');
              hadBump = true; continue;
            }
            const atk = aD ? a : (bD ? b : (Math.hypot(a.vx, a.vy) >= Math.hypot(b.vx, b.vy) ? a : b));
            const def = atk === a ? b : a; const atkD = atk.dashActiveLeft > 0; const gAtk = atk.giantLeft > 0 ? 1.45 : 1.0; const dMass = def.giantLeft > 0 ? 1.6 : 1.0;
            let imp = atkD ? Math.max(MIN_DASH_IMPULSE * atk.dashPower, -velAlongNormal * DASH_KNOCKBACK_MULTIPLIER * (0.75 + 0.25 * atk.dashPower)) : Math.max(MIN_BUMP_SPEED, -velAlongNormal * KNOCKBACK_MULTIPLIER);
            imp *= gAtk; let dImp = imp;
            if (def.guarding) { dImp *= 0.30; this.drainStamina(def, 8); }
            if (def.exhaustedLeft > 0) dImp *= 1.4;
            dImp /= dMass; const aRec = atkD ? imp * 0.35 : imp;
            if (atk === a) { a.vx -= nx * aRec; a.vy -= ny * aRec; b.vx += nx * dImp; b.vy += ny * dImp; }
            else { b.vx += nx * aRec; b.vy += ny * aRec; a.vx -= nx * dImp; a.vy -= ny * dImp; }
            a.lastHitBy = b.id; b.lastHitBy = a.id; this.lastHitAt.set(a.id, this.elapsed); this.lastHitAt.set(b.id, this.elapsed);
            hadBump = true; if (atkD) this.screenShake = Math.max(this.screenShake, 0.35);
          }
        }
      }
    }
    if (hadBump) events.push('bump');
    let hadFall = false;
    for (const p of this.players) {
      if (!p.alive) continue;
      if (Math.hypot(p.x, p.y) > this.arenaRadius) {
        p.alive = false; p.eliminatedAt = this.elapsed; this.eliminationOrder.push(p.id);
        let pushedByName: string | null = null; let koBonus: number | undefined;
        if (p.lastHitBy) {
          const hitAt = this.lastHitAt.get(p.id);
          if (hitAt !== undefined && (this.elapsed - hitAt) <= LAST_HIT_WINDOW_SECONDS) {
            const killer = this.players.find(q => q.id === p.lastHitBy);
            if (killer) { killer.kos += 1; pushedByName = killer.name; koBonus = 25; this.addEffect('ko', p.x, p.y, 'KO! +25'); }
          }
        }
        this.eliminationLog.push({ playerId: p.id, name: p.name, avatar: p.avatar, time: this.elapsed, pushedByName, koBonus });
        hadFall = true;
      }
    }
    if (hadFall) events.push('fall');
    if (this.players.filter(p => p.alive).length <= 1) { this.finished = true; this.finalResult = this.buildResults(); events.push('win'); }
    return { state: this.getState(), finished: this.finished, result: this.finalResult, events };
  }

  getState(): SumoState {
    return {
      gameId: 'sumo', arenaRadius: this.arenaRadius, initialRadius: INITIAL_ARENA_RADIUS, minRadius: MIN_ARENA_RADIUS, playerRadius: PLAYER_RADIUS, elapsed: this.elapsed, players: this.players.map(p => ({ ...p })),
      eliminationLog: this.eliminationLog.slice(-5).map(e => ({ ...e })), subphase: this.subphase, mode: this.mode, round: this.round, totalRounds: this.totalRounds, countdownLeft: this.countdownLeft,
      shrinkStartsIn: Math.max(0, this.shrinkGrace - this.elapsed), powerUps: this.powerUps.map(p => ({ ...p })), hitstopMs: this.hitstopMs, screenShake: this.screenShake, effects: this.effects.map(e => ({ ...e }))
    };
  }

  private attributedPusher(p: SumoPlayerState): string | null {
    if (!p.lastHitBy) return null;
    const hitAt = this.lastHitAt.get(p.id);
    return (hitAt !== undefined && this.elapsed - hitAt <= LAST_HIT_WINDOW_SECONDS) ? this.players.find(q => q.id === p.lastHitBy)?.name ?? null : null;
  }

  private buildResults(): RoundResult {
    const alive = this.players.filter(p => p.alive);
    const elimRev = [...this.eliminationOrder].reverse().map(id => this.players.find(p => p.id === id)).filter((p): p is SumoPlayerState => !!p);
    const ordered = [...alive, ...elimRev];
    const deltas: Record<string, number> = {};
    const standings: RoundStanding[] = ordered.map((p, idx) => {
      const rank = idx + 1; const base = rank === 1 ? 100 : rank === 2 ? 60 : 30;
      const bonus = p.kos * 25; const earned = base + bonus; deltas[p.id] = earned;
      const bDet = p.alive ? 'Bertahan sampai akhir' : `Bertahan ${(p.eliminatedAt ?? 0).toFixed(1)} dtk`;
      return {
        playerId: p.id, name: p.name, avatar: p.avatar, color: p.color, rank, pointsEarned: earned, kos: p.kos,
        detail: bonus > 0 ? `${bDet} · ${p.kos} KO (+${bonus})` : (p.alive ? 'Bertahan sampai akhir!' : bDet)
      };
    });
    return { gameId: 'sumo', standings, deltas, round: this.round, totalRounds: this.totalRounds, mode: this.mode };
  }
}
