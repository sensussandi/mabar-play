import type {
  Player,
  RoundResult,
  RoundStanding,
  SumoEliminationEntry,
  SumoMode,
  SumoPlayerState,
  SumoState,
  SumoSubphase,
} from '../../shared/types';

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
const LAST_HIT_WINDOW_SECONDS = 3.0;

interface InputVec {
  dx: number;
  dy: number;
}

export interface SumoEngineOptions {
  mode?: SumoMode;
  round?: number;
  totalRounds?: number;
  initialSubphase?: SumoSubphase;
}

export class SumoEngine {
  private arenaRadius = INITIAL_ARENA_RADIUS;
  private elapsed = 0;
  private finished = false;
  private finalResult?: RoundResult;
  private readonly players: SumoPlayerState[] = [];
  private readonly inputs = new Map<string, InputVec>();
  private readonly eliminationOrder: string[] = [];
  private readonly eliminationLog: SumoEliminationEntry[] = [];

  private subphase: SumoSubphase;
  private mode: SumoMode;
  private readonly round: number;
  private totalRounds: number;
  private countdownLeft = 0;
  private readonly lastHitAt = new Map<string, number>();

  constructor(players: Player[], options?: SumoEngineOptions) {
    const count = Math.max(players.length, 1);
    const spawnDist = count === 1 ? 0 : SPAWN_RING_RADIUS;

    this.mode = options?.mode ?? 'classic';
    this.round = options?.round ?? 1;
    this.totalRounds = options?.totalRounds ?? 3;
    this.subphase = options?.initialSubphase ?? 'active';

    players.forEach((p, idx) => {
      const angle = (idx / count) * Math.PI * 2;
      this.players.push({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        x: Math.cos(angle) * spawnDist,
        y: Math.sin(angle) * spawnDist,
        vx: 0,
        vy: 0,
        alive: true,
        eliminatedAt: null,
        dashCooldownLeft: 0,
        dashActiveLeft: 0,
        facingAngle: Math.atan2(-Math.sin(angle) * spawnDist, -Math.cos(angle) * spawnDist),
        lastHitBy: null,
      });
      this.inputs.set(p.id, { dx: 0, dy: 0 });
    });
  }

  private get shrinkGrace(): number {
    return this.mode === 'sudden-death'
      ? SUDDEN_DEATH_SHRINK_GRACE_SECONDS
      : DEFAULT_SHRINK_GRACE_SECONDS;
  }

  private get shrinkRate(): number {
    return this.mode === 'sudden-death'
      ? SUDDEN_DEATH_SHRINK_RATE_PX_PER_SEC
      : DEFAULT_SHRINK_RATE_PX_PER_SEC;
  }

  setMode(mode: SumoMode): boolean {
    if (this.subphase !== 'title') return false;
    this.mode = mode;
    this.totalRounds = mode === 'sudden-death' ? 1 : 3;
    return true;
  }

  startCountdown(): boolean {
    if (this.subphase !== 'title') return false;
    this.subphase = 'countdown';
    this.countdownLeft = 3.0;
    return true;
  }

  dash(playerId: string): boolean {
    if (this.subphase !== 'active' || this.finished) return false;
    const player = this.players.find((p) => p.id === playerId);
    if (!player || !player.alive || player.dashCooldownLeft > 0) return false;

    const input = this.inputs.get(playerId) ?? { dx: 0, dy: 0 };
    const inputMag = Math.hypot(input.dx, input.dy);
    let dirX: number;
    let dirY: number;
    if (inputMag > FACING_INPUT_THRESHOLD) {
      dirX = input.dx / inputMag;
      dirY = input.dy / inputMag;
    } else {
      dirX = Math.cos(player.facingAngle);
      dirY = Math.sin(player.facingAngle);
    }

    player.vx += dirX * DASH_IMPULSE;
    player.vy += dirY * DASH_IMPULSE;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > DASH_MAX_SPEED) {
      const scale = DASH_MAX_SPEED / speed;
      player.vx *= scale;
      player.vy *= scale;
    }
    player.dashActiveLeft = DASH_ACTIVE_SECONDS;
    player.dashCooldownLeft = DASH_COOLDOWN_SECONDS;
    return true;
  }

  setInput(playerId: string, dx: number, dy: number): void {
    if (!this.inputs.has(playerId)) return;

    const safeX = typeof dx === 'number' && Number.isFinite(dx) ? dx : 0;
    const safeY = typeof dy === 'number' && Number.isFinite(dy) ? dy : 0;
    const mag = Math.hypot(safeX, safeY);

    if (mag > 1) {
      this.inputs.set(playerId, { dx: safeX / mag, dy: safeY / mag });
    } else {
      this.inputs.set(playerId, { dx: safeX, dy: safeY });
    }
  }

  removePlayer(playerId: string): void {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || !player.alive) return;

    player.alive = false;
    player.vx = 0;
    player.vy = 0;
    player.dashActiveLeft = 0;
    player.eliminatedAt = this.elapsed;
    this.inputs.set(playerId, { dx: 0, dy: 0 });
    this.eliminationOrder.push(playerId);
    this.eliminationLog.push({
      playerId: player.id,
      name: player.name,
      avatar: player.avatar,
      time: this.elapsed,
      pushedByName: this.attributedPusher(player),
    });
  }

  tick(dtSeconds: number): {
    state: SumoState;
    finished: boolean;
    result?: RoundResult;
    events: string[];
  } {
    if (this.finished) {
      return {
        state: this.getState(),
        finished: true,
        result: this.finalResult,
        events: [],
      };
    }

    const dt =
      typeof dtSeconds === 'number' && Number.isFinite(dtSeconds)
        ? Math.min(Math.max(dtSeconds, 0), 0.1)
        : 0;

    const events: string[] = [];

    if (this.subphase === 'title') {
      return { state: this.getState(), finished: false, events };
    }

    if (this.subphase === 'countdown') {
      this.countdownLeft = Math.max(0, this.countdownLeft - dt);
      if (this.countdownLeft <= 0) {
        this.subphase = 'active';
        events.push('start');
      }
      return { state: this.getState(), finished: false, events };
    }

    this.elapsed += dt;

    // Expire last-hit attribution beyond the window
    if (this.lastHitAt.size > 0) {
      for (const p of this.players) {
        if (!p.lastHitBy) continue;
        const hitAt = this.lastHitAt.get(p.id);
        if (hitAt !== undefined && this.elapsed - hitAt > LAST_HIT_WINDOW_SECONDS) {
          p.lastHitBy = null;
          this.lastHitAt.delete(p.id);
        }
      }
    }

    // Decrement dash timers
    for (const p of this.players) {
      if (!p.alive) continue;
      p.dashCooldownLeft = Math.max(0, p.dashCooldownLeft - dt);
      p.dashActiveLeft = Math.max(0, p.dashActiveLeft - dt);
    }

    // Shrink arena after grace period
    if (this.elapsed > this.shrinkGrace) {
      this.arenaRadius = Math.max(
        MIN_ARENA_RADIUS,
        this.arenaRadius - this.shrinkRate * dt,
      );
    }

    // Integrate acceleration, damping, and position for alive players
    const dampingFactor = Math.exp(-DAMPING * dt);
    const speedCap = DASH_MAX_SPEED;
    for (const p of this.players) {
      if (!p.alive) continue;
      const input = this.inputs.get(p.id) ?? { dx: 0, dy: 0 };

      p.vx = (p.vx + input.dx * ACCELERATION * dt) * dampingFactor;
      p.vy = (p.vy + input.dy * ACCELERATION * dt) * dampingFactor;

      const speed = Math.hypot(p.vx, p.vy);
      if (speed > speedCap) {
        const scale = speedCap / speed;
        p.vx *= scale;
        p.vy *= scale;
      }

      // Facing direction: input-driven when moving, else velocity-driven
      const inputMag = Math.hypot(input.dx, input.dy);
      if (inputMag > FACING_INPUT_THRESHOLD) {
        p.facingAngle = Math.atan2(input.dy, input.dx);
      } else if (Math.hypot(p.vx, p.vy) > FACING_SPEED_THRESHOLD) {
        p.facingAngle = Math.atan2(p.vy, p.vx);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Elastic circle-circle collisions with bumper knockback
    const minDist = PLAYER_RADIUS * 2;
    let hadBump = false;
    for (let i = 0; i < this.players.length; i++) {
      const a = this.players[i];
      if (!a.alive) continue;

      for (let j = i + 1; j < this.players.length; j++) {
        const b = this.players[j];
        if (!b.alive) continue;

        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);

        if (dist < minDist) {
          if (dist < 1e-6) {
            dx = 1;
            dy = 0;
            dist = 1;
          }
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          // Separate overlapping circles symmetrically
          a.x -= nx * (overlap / 2);
          a.y -= ny * (overlap / 2);
          b.x += nx * (overlap / 2);
          b.y += ny * (overlap / 2);

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const booster = a.dashActiveLeft > 0;
            const defender = b.dashActiveLeft > 0;
            const multiplier = booster
              ? DASH_KNOCKBACK_MULTIPLIER
              : KNOCKBACK_MULTIPLIER;
            const rawImpulse = -velAlongNormal * multiplier;
            const minImpulse = booster ? MIN_DASH_IMPULSE : MIN_BUMP_SPEED;
            const impulse = Math.max(rawImpulse, minImpulse);

            a.vx -= nx * impulse;
            a.vy -= ny * impulse;
            b.vx += nx * impulse;
            b.vy += ny * impulse;

            // Track bump attribution with timestamp
            a.lastHitBy = b.id;
            b.lastHitBy = a.id;
            this.lastHitAt.set(a.id, this.elapsed);
            this.lastHitAt.set(b.id, this.elapsed);
            hadBump = true;
          }
        }
      }
    }

    if (hadBump) {
      events.push('bump');
    }

    // Check ring-out eliminations
    let hadFall = false;
    for (const p of this.players) {
      if (!p.alive) continue;
      if (Math.hypot(p.x, p.y) > this.arenaRadius) {
        p.alive = false;
        p.eliminatedAt = this.elapsed;
        this.eliminationOrder.push(p.id);
        this.eliminationLog.push({
          playerId: p.id,
          name: p.name,
          avatar: p.avatar,
          time: this.elapsed,
          pushedByName: this.attributedPusher(p),
        });
        hadFall = true;
      }
    }

    if (hadFall) {
      events.push('fall');
    }

    const alivePlayers = this.players.filter((p) => p.alive);
    if (alivePlayers.length <= 1) {
      this.finished = true;
      this.finalResult = this.buildResults();
      events.push('win');
    }

    return {
      state: this.getState(),
      finished: this.finished,
      result: this.finalResult,
      events,
    };
  }

  getState(): SumoState {
    return {
      gameId: 'sumo',
      arenaRadius: this.arenaRadius,
      initialRadius: INITIAL_ARENA_RADIUS,
      minRadius: MIN_ARENA_RADIUS,
      playerRadius: PLAYER_RADIUS,
      elapsed: this.elapsed,
      players: this.players.map((p) => ({ ...p })),
      eliminationLog: this.eliminationLog.slice(-5).map((e) => ({ ...e })),
      subphase: this.subphase,
      mode: this.mode,
      round: this.round,
      totalRounds: this.totalRounds,
      countdownLeft: this.countdownLeft,
      shrinkStartsIn: Math.max(0, this.shrinkGrace - this.elapsed),
    };
  }

  /** Name of the last bumper if within the attribution window. */
  private attributedPusher(p: SumoPlayerState): string | null {
    if (!p.lastHitBy) return null;
    const hitAt = this.lastHitAt.get(p.id);
    if (hitAt !== undefined && this.elapsed - hitAt <= LAST_HIT_WINDOW_SECONDS) {
      const pusher = this.players.find((q) => q.id === p.lastHitBy);
      return pusher?.name ?? null;
    }
    return null;
  }

  private buildResults(): RoundResult {
    const alive = this.players.filter((p) => p.alive);
    const eliminatedReverse = [...this.eliminationOrder]
      .reverse()
      .map((id) => this.players.find((p) => p.id === id))
      .filter((p): p is SumoPlayerState => Boolean(p));

    const ordered = [...alive, ...eliminatedReverse];
    const deltas: Record<string, number> = {};
    const standings: RoundStanding[] = ordered.map((p, index) => {
      const rank = index + 1;
      const pointsEarned = rank === 1 ? 100 : rank === 2 ? 60 : 30;
      deltas[p.id] = pointsEarned;
      return {
        playerId: p.id,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        rank,
        pointsEarned,
        detail: p.alive
          ? 'Bertahan sampai akhir!'
          : `Bertahan ${(p.eliminatedAt ?? 0).toFixed(1)} dtk`,
      };
    });

    return {
      gameId: 'sumo',
      standings,
      deltas,
      round: this.round,
      totalRounds: this.totalRounds,
      mode: this.mode,
    };
  }
}