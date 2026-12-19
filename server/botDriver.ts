import type { SumoEngine } from './games/sumoEngine';
import type { QuizEngine } from './games/quizEngine';
import type { TapRaceEngine } from './games/tapRaceEngine';

const BOT_NAMES = [
  'CPU Raka',
  'CPU Bima',
  'CPU Nadia',
  'CPU Siti',
  'CPU Edo',
  'CPU Tara',
  'CPU Kiko',
  'CPU Mira',
];

const BOT_COLORS = [
  '#DC2626',
  '#2563EB',
  '#16A34A',
  '#D97706',
  '#9333EA',
  '#0891B2',
  '#E11D48',
  '#65A30D',
];

export class BotDriver {
  private readonly botIds: Set<string>;
  private readonly chargeHoldLeft = new Map<string, number>();
  private readonly guardHoldLeft = new Map<string, number>();
  private readonly decisionCooldown = new Map<string, number>();
  private readonly quizAnswered = new Set<string>();
  private readonly quizDelay = new Map<string, number>();
  private readonly tapAccumulator = new Map<string, number>();
  private lastQuizRound = -1;

  constructor(botIds: string[]) {
    this.botIds = new Set(botIds);
  }

  static getNextBotDetails(existingPlayers: { name: string; color: string; isBot?: boolean }[]): {
    name: string;
    color: string;
    avatar: string;
  } {
    const usedNames = new Set(existingPlayers.map((p) => p.name));
    const name = BOT_NAMES.find((n) => !usedNames.has(n)) ?? `CPU Bot ${Math.floor(Math.random() * 100)}`;

    const usedColors = new Set(existingPlayers.map((p) => p.color));
    const color = BOT_COLORS.find((c) => !usedColors.has(c)) ?? BOT_COLORS[Math.floor(Math.random() * BOT_COLORS.length)];

    return {
      name,
      color,
      avatar: '🤖',
    };
  }

  stepSumo(engine: SumoEngine, dtSeconds: number): void {
    const state = engine.getState();
    if (state.subphase !== 'active') return;

    for (const botId of this.botIds) {
      const bot = state.players.find((p) => p.id === botId);
      if (!bot || !bot.alive || bot.stunLeft > 0) continue;

      const dt = Math.max(0, dtSeconds);
      const chargeTime = (this.chargeHoldLeft.get(botId) ?? 0) - dt;
      const guardTime = (this.guardHoldLeft.get(botId) ?? 0) - dt;
      const cool = (this.decisionCooldown.get(botId) ?? 0) - dt;

      this.chargeHoldLeft.set(botId, Math.max(0, chargeTime));
      this.guardHoldLeft.set(botId, Math.max(0, guardTime));
      this.decisionCooldown.set(botId, Math.max(0, cool));

      if (guardTime <= 0 && bot.guarding) {
        engine.setGuard(botId, false);
      }
      if (chargeTime <= 0 && bot.charging) {
        engine.releaseCharge(botId);
      }

      // Edge safety: prioritize steering back toward center before chasing opponents
      const dist = Math.hypot(bot.x, bot.y);
      if (dist > state.arenaRadius * 0.72) {
        const nx = -bot.x / dist;
        const ny = -bot.y / dist;
        engine.setInput(botId, nx, ny);
        if (dist > state.arenaRadius * 0.84 && bot.dashCooldownLeft <= 0 && bot.exhaustedLeft <= 0) {
          engine.dash(botId);
        }
        continue;
      }

      // Power-up grab
      let targetX = 0;
      let targetY = 0;
      let hasTarget = false;
      let nearestDist = Infinity;

      for (const pu of state.powerUps) {
        const d = Math.hypot(pu.x - bot.x, pu.y - bot.y);
        if (d < nearestDist && d <= 160 && Math.hypot(pu.x, pu.y) <= state.arenaRadius * 0.85) {
          nearestDist = d;
          targetX = pu.x;
          targetY = pu.y;
          hasTarget = true;
        }
      }

      // Nearest alive opponent
      let nearestOpponent: (typeof state.players)[number] | null = null;
      let minOppDist = Infinity;
      for (const p of state.players) {
        if (p.id === botId || !p.alive) continue;
        const d = Math.hypot(p.x - bot.x, p.y - bot.y);
        if (d < minOppDist) {
          minOppDist = d;
          nearestOpponent = p;
        }
      }

      if (!hasTarget && nearestOpponent) {
        targetX = nearestOpponent.x;
        targetY = nearestOpponent.y;
        hasTarget = true;
      }

      if (hasTarget) {
        const dx = targetX - bot.x;
        const dy = targetY - bot.y;
        const dMag = Math.hypot(dx, dy);
        if (dMag > 1e-3) {
          engine.setInput(botId, dx / dMag, dy / dMag);
        }
      }

      if (nearestOpponent && (this.decisionCooldown.get(botId) ?? 0) <= 0) {
        // If opponent is dashing/charging within 130 units, trigger Guard / Perfect Counter
        const oppDashing = nearestOpponent.dashActiveLeft > 0 || nearestOpponent.charging;
        if (
          oppDashing &&
          minOppDist <= 130 &&
          bot.exhaustedLeft <= 0 &&
          bot.stamina > 25 &&
          !bot.guarding &&
          !bot.charging
        ) {
          engine.setGuard(botId, true);
          this.guardHoldLeft.set(botId, 0.42);
          this.decisionCooldown.set(botId, 1.1);
        } else if (
          minOppDist <= 190 &&
          bot.dashCooldownLeft <= 0 &&
          bot.exhaustedLeft <= 0 &&
          bot.stamina >= 35 &&
          !bot.charging &&
          !bot.guarding
        ) {
          engine.startCharge(botId);
          const hold = 0.35 + Math.random() * 0.45;
          this.chargeHoldLeft.set(botId, hold);
          this.decisionCooldown.set(botId, 0.85);
        }
      }
    }
  }

  stepQuiz(engine: QuizEngine, dtSeconds: number): void {
    const state = engine.getState();
    if (state.subphase !== 'question') return;

    if (this.lastQuizRound !== state.round) {
      this.lastQuizRound = state.round;
      this.quizAnswered.clear();
      this.quizDelay.clear();
      for (const id of this.botIds) {
        // Scaled delay: comfortable within 5s/10s/15s durations
        const delay = Math.max(0.8, state.duration * (0.22 + Math.random() * 0.45));
        this.quizDelay.set(id, delay);
      }
    }

    const dt = Math.max(0, dtSeconds);
    const correctIndex = engine.getCurrentCorrectIndex();
    for (const botId of this.botIds) {
      if (this.quizAnswered.has(botId)) continue;
      const answeredList = state.answeredPlayerIds ?? [];
      if (answeredList.includes(botId)) {
        this.quizAnswered.add(botId);
        continue;
      }

      const left = (this.quizDelay.get(botId) ?? 2.0) - dt;
      this.quizDelay.set(botId, Math.max(0, left));

      if (left <= 0) {
        this.quizAnswered.add(botId);
        // 65% correct accuracy across all categories
        const isCorrect = Math.random() < 0.65;
        let chosenOption = 0;
        if (isCorrect && correctIndex !== null && correctIndex !== undefined) {
          chosenOption = correctIndex;
        } else {
          const wrongOptions = [0, 1, 2, 3].filter((i) => i !== correctIndex);
          chosenOption = wrongOptions[Math.floor(Math.random() * wrongOptions.length)] ?? 0;
        }
        engine.submitAnswer(botId, chosenOption);
      }
    }
  }

  stepTapRace(engine: TapRaceEngine, dtSeconds: number): void {
    const state = engine.getState();
    const dt = Math.max(0, dtSeconds);

    for (const botId of this.botIds) {
      const racer = state.players.find((p) => p.id === botId);
      if (!racer || !racer.active || racer.finishRank !== null) continue;

      if (racer.boostCooldownLeft <= 0) {
        engine.boost(botId);
      }

      const acc = (this.tapAccumulator.get(botId) ?? 0) + dt;
      // ~5 taps per second (every 0.2s), slightly varied per bot
      const tapInterval = 0.18 + (hashCode(botId) % 5) * 0.04;
      if (acc >= tapInterval) {
        this.tapAccumulator.set(botId, acc % tapInterval);
        engine.tap(botId);
      } else {
        this.tapAccumulator.set(botId, acc);
      }
    }
  }
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}
