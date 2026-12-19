import type {
  Player,
  RoundResult,
  RoundStanding,
  TapRacePlayerState,
  TapRaceState,
} from '../../shared/types';

export const MIN_TAP_INTERVAL_MS = 50;
export const BOOST_COOLDOWN_MS = 4000;
export const TAP_PROGRESS_STEP = 2.5;
export const BOOST_PROGRESS_STEP = 10;
export const FINISH_GRACE_SECONDS = 3;
const BOOST_VISUAL_DURATION = 0.8;

export interface TapRaceEngineOptions {
  maxDuration?: number;
}

interface InternalRacer extends TapRacePlayerState {
  lastTapAtMs: number;
  boostAvailableAtMs: number;
}

export class TapRaceEngine {
  private readonly maxDuration: number;
  private elapsed = 0;
  private firstFinishElapsed: number | null = null;
  private finishedCount = 0;
  private finished = false;
  private finalResult?: RoundResult;
  private lastNowMs: number;
  private readonly players: InternalRacer[];

  constructor(players: Player[], options: TapRaceEngineOptions = {}) {
    this.maxDuration = options.maxDuration ?? 30;
    this.lastNowMs = Date.now();
    this.players = players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      progress: 0,
      taps: 0,
      boostCooldownLeft: 0,
      boostActiveLeft: 0,
      finishRank: null,
      finishTime: null,
      active: true,
      lastTapAtMs: Number.NEGATIVE_INFINITY,
      boostAvailableAtMs: Number.NEGATIVE_INFINITY,
    }));
  }

  tap(playerId: string, nowMs: number = Date.now()): boolean {
    if (this.finished) return false;
    const racer = this.players.find((p) => p.id === playerId);
    if (!racer || !racer.active || racer.finishRank !== null) return false;

    this.lastNowMs = nowMs;
    if (nowMs - racer.lastTapAtMs < MIN_TAP_INTERVAL_MS) {
      return false;
    }

    racer.lastTapAtMs = nowMs;
    racer.taps += 1;
    this.advanceRacer(racer, TAP_PROGRESS_STEP);
    return true;
  }

  boost(playerId: string, nowMs: number = Date.now()): boolean {
    if (this.finished) return false;
    const racer = this.players.find((p) => p.id === playerId);
    if (!racer || !racer.active || racer.finishRank !== null) return false;

    this.lastNowMs = nowMs;
    if (nowMs < racer.boostAvailableAtMs) {
      return false;
    }

    racer.boostAvailableAtMs = nowMs + BOOST_COOLDOWN_MS;
    racer.boostCooldownLeft = BOOST_COOLDOWN_MS / 1000;
    racer.boostActiveLeft = BOOST_VISUAL_DURATION;
    this.advanceRacer(racer, BOOST_PROGRESS_STEP);
    return true;
  }

  removePlayer(playerId: string): void {
    const racer = this.players.find((p) => p.id === playerId);
    if (!racer) return;
    racer.active = false;
  }

  tick(
    dtSeconds: number,
    nowMs: number = Date.now(),
  ): {
    state: TapRaceState;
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
        ? Math.max(dtSeconds, 0)
        : 0;

    this.lastNowMs = nowMs;
    this.elapsed += dt;

    for (const r of this.players) {
      r.boostCooldownLeft = Math.max(
        0,
        Number(((r.boostAvailableAtMs - nowMs) / 1000).toFixed(2)),
      );
      if (r.boostActiveLeft > 0) {
        r.boostActiveLeft = Math.max(0, Number((r.boostActiveLeft - dt).toFixed(2)));
      }
    }

    const activePlayers = this.players.filter((p) => p.active);
    const allActiveFinished =
      activePlayers.length === 0 ||
      activePlayers.every((p) => p.finishRank !== null);
    const graceExpired =
      this.firstFinishElapsed !== null &&
      this.elapsed - this.firstFinishElapsed >= FINISH_GRACE_SECONDS;
    const timeExpired = this.elapsed >= this.maxDuration;

    const events: string[] = [];

    if (allActiveFinished || graceExpired || timeExpired) {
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

  getState(): TapRaceState {
    const now = this.lastNowMs;
    return {
      gameId: 'tap-race',
      timeLeft: Number(Math.max(0, this.maxDuration - this.elapsed).toFixed(2)),
      maxDuration: this.maxDuration,
      elapsed: Number(this.elapsed.toFixed(2)),
      firstFinishElapsed: this.firstFinishElapsed,
      players: this.players.map((r) => ({
        id: r.id,
        name: r.name,
        avatar: r.avatar,
        color: r.color,
        progress: Number(r.progress.toFixed(2)),
        taps: r.taps,
        boostCooldownLeft: Math.max(
          0,
          Number(((r.boostAvailableAtMs - now) / 1000).toFixed(2)),
        ),
        boostActiveLeft: r.boostActiveLeft,
        finishRank: r.finishRank,
        finishTime: r.finishTime,
        active: r.active,
      })),
    };
  }

  private advanceRacer(racer: InternalRacer, delta: number): void {
    racer.progress = Math.min(100, racer.progress + delta);
    if (racer.progress >= 100 && racer.finishRank === null) {
      this.finishedCount += 1;
      racer.finishRank = this.finishedCount;
      racer.finishTime = Number(this.elapsed.toFixed(2));
      if (this.firstFinishElapsed === null) {
        this.firstFinishElapsed = this.elapsed;
      }
    }
  }

  private buildResults(): RoundResult {
    const sorted = [...this.players].sort((a, b) => {
      if (a.finishRank !== null && b.finishRank !== null) {
        return a.finishRank - b.finishRank;
      }
      if (a.finishRank !== null) return -1;
      if (b.finishRank !== null) return 1;
      return b.progress - a.progress;
    });

    const deltas: Record<string, number> = {};
    const standings: RoundStanding[] = sorted.map((p, idx) => {
      const rank = idx + 1;
      const pointsEarned =
        rank === 1 ? 100 : rank === 2 ? 70 : rank === 3 ? 50 : 30;
      deltas[p.id] = pointsEarned;
      return {
        playerId: p.id,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        rank,
        pointsEarned,
        detail:
          p.finishTime !== null
            ? `Finis dalam ${p.finishTime.toFixed(1)} dtk (${p.taps} tap)`
            : `${Math.round(p.progress)}% lintasan (${p.taps} tap)`,
      };
    });

    return {
      gameId: 'tap-race',
      standings,
      deltas,
    };
  }
}
