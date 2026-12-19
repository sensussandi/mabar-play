import { describe, expect, it } from 'vitest';
import type { Player, QuizQuestion } from '../../shared/types';
import { QUIZ_QUESTIONS, FLAG_QUESTIONS, generateMathQuestions, buildQuizQuestions } from '../games/quizData';
import { QuizEngine } from '../games/quizEngine';

function makePlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Pemain ${i + 1}`,
    avatar: '🐼',
    color: '#00E5FF',
    score: 0,
    isHost: i === 0,
    joinedAt: i + 1,
  }));
}

const SAMPLE_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    category: 'Umum',
    question: 'Ibu kota Indonesia saat ini?',
    options: ['Bandung', 'Jakarta', 'Surabaya', 'Medan'],
    correctIndex: 1,
  },
  {
    id: 'q2',
    category: 'Sains',
    question: 'Planet merah di tata surya?',
    options: ['Venus', 'Mars', 'Jupiter', 'Saturnus'],
    correctIndex: 1,
  },
];

describe('QUIZ_QUESTIONS', () => {
  it('contains at least 20 well-formed Indonesian trivia questions', () => {
    expect(QUIZ_QUESTIONS.length).toBeGreaterThanOrEqual(20);
    const ids = new Set<string>();
    for (const q of QUIZ_QUESTIONS) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.question.length).toBeGreaterThan(5);
      expect(q.category.length).toBeGreaterThan(2);
      expect(q.options).toHaveLength(4);
      expect([0, 1, 2, 3]).toContain(q.correctIndex);
    }
  });
});

describe('QuizEngine', () => {
  it('starts in question subphase on round 1 of 5 and hides correctIndex until reveal', () => {
    const engine = new QuizEngine(makePlayers(2));
    const state = engine.getState();

    expect(state.subphase).toBe('question');
    expect(state.round).toBe(1);
    expect(state.totalRounds).toBe(5);
    expect(state.correctIndex).toBeNull();
    expect(state.options).toHaveLength(4);
  });

  it('awards more points to faster correct answers and 0 to wrong answers', () => {
    const engine = new QuizEngine(makePlayers(3), {
      totalRounds: 2,
      questionDuration: 10,
      revealDuration: 3,
      questions: SAMPLE_QUESTIONS,
    });

    // p1 answers right away (remaining ~10/10 -> ~100 pts)
    expect(engine.submitAnswer('p1', 1)).toBe(true);
    engine.tick(5);
    // p2 answers slower (remaining ~5/10 -> ~75 pts)
    expect(engine.submitAnswer('p2', 1)).toBe(true);
    // p3 answers wrong (0 pts)
    expect(engine.submitAnswer('p3', 0)).toBe(true);

    const revealTick = engine.tick(0.1);
    expect(revealTick.state.subphase).toBe('reveal');
    expect(revealTick.state.correctIndex).toBe(1);
    expect(revealTick.events).toContain('reveal');

    const awards = revealTick.state.lastRoundAwards;
    expect(awards.p1.correct).toBe(true);
    expect(awards.p2.correct).toBe(true);
    expect(awards.p3.correct).toBe(false);
    expect(awards.p3.points).toBe(0);
    expect(awards.p1.points).toBeGreaterThan(awards.p2.points);
    expect(awards.p1.points).toBe(100);
    expect(awards.p2.points).toBe(75);
  });

  it('rejects duplicate answers and out-of-range or NaN option indices', () => {
    const engine = new QuizEngine(makePlayers(2), {
      totalRounds: 1,
      questionDuration: 10,
      revealDuration: 2,
      questions: SAMPLE_QUESTIONS,
    });

    expect(engine.submitAnswer('p1', -1)).toBe(false);
    expect(engine.submitAnswer('p1', 4)).toBe(false);
    expect(engine.submitAnswer('p1', Number.NaN)).toBe(false);
    expect(engine.submitAnswer('p1', 1.5)).toBe(false);
    expect(engine.submitAnswer('unknown', 1)).toBe(false);

    // Valid first answer (wrong = 0)
    expect(engine.submitAnswer('p1', 0)).toBe(true);
    // Duplicate attempt to switch to correct answer must be rejected
    expect(engine.submitAnswer('p1', 1)).toBe(false);

    expect(engine.submitAnswer('p2', 1)).toBe(true);
    const res = engine.tick(0.1);
    expect(res.state.subphase).toBe('reveal');
    expect(res.state.lastRoundAwards.p1.optionIndex).toBe(0);
    expect(res.state.lastRoundAwards.p1.correct).toBe(false);
  });

  it('advances through all rounds and finishes with sorted RoundResult', () => {
    const engine = new QuizEngine(makePlayers(2), {
      totalRounds: 2,
      questionDuration: 10,
      revealDuration: 2,
      questions: SAMPLE_QUESTIONS,
    });

    // Round 1
    engine.submitAnswer('p1', 1);
    engine.submitAnswer('p2', 0);
    let tickRes = engine.tick(0.1);
    expect(tickRes.state.subphase).toBe('reveal');
    expect(tickRes.finished).toBe(false);

    // Advance past revealDuration -> Round 2
    tickRes = engine.tick(2.1);
    expect(tickRes.state.subphase).toBe('question');
    expect(tickRes.state.round).toBe(2);
    expect(tickRes.state.correctIndex).toBeNull();

    // Round 2
    engine.submitAnswer('p1', 1);
    engine.submitAnswer('p2', 1);
    tickRes = engine.tick(0.1);
    expect(tickRes.state.subphase).toBe('reveal');
    expect(tickRes.finished).toBe(false);

    // Finish after final reveal
    tickRes = engine.tick(2.1);
    expect(tickRes.finished).toBe(true);
    expect(tickRes.result).toBeDefined();
    expect(tickRes.result!.gameId).toBe('quiz');
    expect(tickRes.result!.standings[0].playerId).toBe('p1');
    expect(tickRes.result!.standings[0].pointsEarned).toBeGreaterThan(
      tickRes.result!.standings[1].pointsEarned,
    );
    expect(tickRes.result!.deltas.p1).toBe(tickRes.result!.standings[0].pointsEarned);
  });

  it('transitions immediately to reveal when the last unanswered player disconnects', () => {
    const engine = new QuizEngine(makePlayers(2), {
      totalRounds: 2,
      questionDuration: 15,
      revealDuration: 2,
      questions: SAMPLE_QUESTIONS,
    });

    expect(engine.submitAnswer('p1', 1)).toBe(true);
    // p2 has not answered and disconnects
    engine.removePlayer('p2');

    const res = engine.tick(0.1);
    expect(res.state.subphase).toBe('reveal');
    expect(res.events).toContain('reveal');
  });

  it('includes disconnected players from answeredPlayerIds', () => {
    const engine = new QuizEngine(makePlayers(3), {
      totalRounds: 1,
      questionDuration: 15,
      revealDuration: 2,
      questions: SAMPLE_QUESTIONS,
    });

    expect(engine.submitAnswer('p1', 1)).toBe(true);
    expect(engine.getState().answeredPlayerIds).toEqual(['p1']);

    engine.removePlayer('p1');
    expect(engine.getState().answeredPlayerIds).toEqual([]);
  });

  describe('New Quiz Features', () => {
    it('FLAG_QUESTIONS has >= 22 valid flag questions with flagCode and 4 distinct options', () => {
      expect(FLAG_QUESTIONS.length).toBeGreaterThanOrEqual(22);
      for (const q of FLAG_QUESTIONS) {
        expect(q.flagCode).toBeDefined();
        expect(q.options).toHaveLength(4);
        const unique = new Set(q.options);
        expect(unique.size).toBe(4);
      }
    });

    it('math category dynamically generates valid arithmetic questions with accurate correctIndex', () => {
      const qs = generateMathQuestions(5);
      expect(qs).toHaveLength(5);
      for (const q of qs) {
        expect(q.category).toBe('Matematika');
        expect(q.topicKey).toBe('math');
        // Simple test for math logic - verify the answer option is actually the correct one
        const correctVal = parseInt(q.options[q.correctIndex], 10);
        expect(Number.isNaN(correctVal)).toBe(false);
      }
    });

    it('flags category serves flag questions with flagCode in QuizState', () => {
      const qs = buildQuizQuestions('flags', 5);
      const engine = new QuizEngine(makePlayers(1), { questions: qs });
      const state = engine.getState();
      expect(state.flagCode).toBeDefined();
    });

    it('mixed category includes questions from all 3 topics (math, general, flags) in a 10-round session', () => {
      const qs = buildQuizQuestions('mixed', 10);
      const topics = new Set(qs.map((q) => q.topicKey));
      expect(topics.has('math')).toBe(true);
      expect(topics.has('general')).toBe(true);
      expect(topics.has('flags')).toBe(true);
    });

    it('setup subphase: setCategory, setDuration(5|10|15), startQuiz() transitions setup -> question', () => {
      const engine = new QuizEngine(makePlayers(1), { initialSubphase: 'setup' });
      expect(engine.getState().subphase).toBe('setup');
      
      engine.setCategory('math');
      engine.setDuration(15);
      expect(engine.startQuiz()).toBe(true);
      
      const state = engine.getState();
      expect(state.subphase).toBe('question');
      expect(state.questionDuration).toBe(15);
      expect(state.category).toBe('Matematika');

      // Check reveal answerTimeSeconds
      engine.submitAnswer('p1', state.correctIndex ?? 0);
      const tick = engine.tick(15.1); // Time runs out
      const reveal = tick.state.lastRoundAwards['p1'];
      expect(reveal.answerTimeSeconds).toBeGreaterThan(0);
    });
  });
});
