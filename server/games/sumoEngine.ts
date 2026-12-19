import type {
  Player,
  RoundResult,
  RoundStanding,
  SumoEliminationEntry,
  SumoPlayerState,
  SumoState,
} from '../../shared/types';

const INITIAL_ARENA_RADIUS = 260;
const MIN_ARENA_RADIUS = 90;
const PLAYER_RADIUS = 24;
const SPAWN_RING_RADIUS = 130;

const SHRINK_GRACE_SECONDS = 5;
const SHRINK_RATE_PX_PER_SEC = 8;

const ACCELERATION = 680;
const DAMPING = 2.4;
const MAX_SPEED = 440;
const KNOCKBACK_MULTIPLIER = 1.65;
const MIN_BUMP_SPEED = 110;

interface InputVec {
  dx: number;
  dy: number;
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

  constructor(players: Player[]) {
    const count = Math.max(players.length, 1);
    const spawnDist = count === 1 ? 0 : SPAWN_RING_RADIUS;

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
      });
      this.inputs.set(p.id, { dx: 0, dy: 0 });
    });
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
    player.eliminatedAt = this.elapsed;
    this.inputs.set(playerId, { dx: 0, dy: 0 });
    this.eliminationOrder.push(playerId);
    this.eliminationLog.push({
      playerId: player.id,
      name: player.name,
      avatar: player.avatar,
      time: this.elapsed,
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
    this.elapsed += dt;

    // Shrink arena after grace period
    if (this.elapsed > SHRINK_GRACE_SECONDS) {
      this.arenaRadius = Math.max(
        MIN_ARENA_RADIUS,
        this.arenaRadius - SHRINK_RATE_PX_PER_SEC * dt,
      );
    }

    // Integrate acceleration, damping, and position for alive players
    const dampingFactor = Math.exp(-DAMPING * dt);
    for (const p of this.players) {
      if (!p.alive) continue;
      const input = this.inputs.get(p.id) ?? { dx: 0, dy: 0 };

      p.vx = (p.vx + input.dx * ACCELERATION * dt) * dampingFactor;
      p.vy = (p.vy + input.dy * ACCELERATION * dt) * dampingFactor;

      const speed = Math.hypot(p.vx, p.vy);
      if (speed > MAX_SPEED) {
        const scale = MAX_SPEED / speed;
        p.vx *= scale;
        p.vy *= scale;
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
            const rawImpulse = -velAlongNormal * KNOCKBACK_MULTIPLIER;
            const impulse = Math.max(rawImpulse, MIN_BUMP_SPEED);

            a.vx -= nx * impulse;
            a.vy -= ny * impulse;
            b.vx += nx * impulse;
            b.vy += ny * impulse;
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
    };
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
    };
  }
}
