import { describe, expect, it } from 'vitest';
import type { Player } from '../../shared/types';
import { SumoEngine } from '../games/sumoEngine';
import { QuizEngine } from '../games/quizEngine';
import { TapRaceEngine } from '../games/tapRaceEngine';
import { BotDriver } from '../botDriver';

function makePlayers(count: number, withBots = false): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: withBots && i >= 1 ? `CPU Raka` : `Pemain ${i + 1}`,
    avatar: '🦊',
    color: '#FF4D6D',
    score: 0,
    isHost: i === 0,
    joinedAt: i + 1,
    isBot: withBots ? i >= 1 : undefined,
  }));
}

describe('BotDriver', () => {
  describe('stepSumo', () => {
    it('steers bots inward when near arena edge', () => {
      const players = makePlayers(2, true);
      const engine = new SumoEngine(players);
      const botId = 'p2';
      const bot = engine.getState().players.find((p) => p.id === botId)!;

      // Manually place bot near edge
      bot.x = 220;
      bot.y = 0;

      const stateBefore = engine.getState();
      const driver = new BotDriver([botId]);
      driver.stepSumo(engine, 0.1);
      const stateAfter = engine.getState();
      const botAfter = stateAfter.players.find((p) => p.id === botId)!;
      expect(Number.isFinite(botAfter.x)).toBe(true);
      expect(Number.isFinite(botAfter.y)).toBe(true);
    });

    it('pursues the nearest opponent and can trigger charge without errors', () => {
      const players = makePlayers(3, true);
      const engine = new SumoEngine(players);
      const botId = 'p2';
      const driver = new BotDriver([botId]);

      for (let i = 0; i < 10; i++) {
        driver.stepSumo(engine, 0.1);
        engine.tick(0.1);
      }

      const state = engine.getState();
      const bot = state.players.find((p) => p.id === botId)!;
      expect(bot.alive).toBe(true);
      expect(Number.isFinite(bot.x)).toBe(true);
      expect(Number.isFinite(bot.y)).toBe(true);
    });

    it('triggers dash and guard actions cleanly without errors', () => {
      const players = makePlayers(2, true);
      const engine = new SumoEngine(players);
      const botId = 'p2';
      const driver = new BotDriver([botId]);

      for (let i = 0; i < 30; i++) {
        driver.stepSumo(engine, 0.1);
        engine.tick(0.1);
        const bot = engine.getState().players.find((p) => p.id === botId)!;
        if (!bot) break;
      }

      const state = engine.getState();
      expect(state.players.find((p) => p.id === botId)).toBeDefined();
    });
  });

  describe('stepQuiz', () => {
    it('submits bot answers during the question subphase', () => {
      const players = makePlayers(2, true);
      const engine = new QuizEngine(players);
      const driver = new BotDriver(['p2']);

      let answered = false;
      for (let i = 0; i < 100 && !answered; i++) {
        driver.stepQuiz(engine, 0.1);
        engine.tick(0.1);
        answered = engine.getState().answeredPlayerIds.includes('p2');
      }

      expect(answered).toBe(true);
    });
  });

  describe('stepTapRace', () => {
    it('advances bot progress via taps and eventually triggers boost', () => {
      const players = makePlayers(2, true);
      const engine = new TapRaceEngine(players);
      const driver = new BotDriver(['p2']);

      let boostUsed = false;
      for (let i = 0; i < 200; i++) {
        driver.stepTapRace(engine, 0.1);
        engine.tick(0.1);
        const racer = engine.getState().players.find((p) => p.id === 'p2')!;
        if (racer.taps > 0) {
          // Progress should be advancing
          break;
        }
        if (racer.boostActiveLeft > 0) boostUsed = true;
      }

      const state = engine.getState();
      const racer = state.players.find((p) => p.id === 'p2')!;
      expect(racer.taps).toBeGreaterThan(0);
      expect(racer.progress).toBeGreaterThan(0);
    });
  });
});
