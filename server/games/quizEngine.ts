import type {
  Player,
  QuizAnswerAward,
  QuizCategory,
  QuizDurationOption,
  QuizQuestion,
  QuizState,
  QuizSubphase,
  RoundResult,
  RoundStanding,
} from '../../shared/types';
import { QUIZ_QUESTIONS, buildQuizQuestions } from './quizData';

export interface QuizEngineOptions {
  totalRounds?: number;
  questionDuration?: number;
  revealDuration?: number;
  questions?: QuizQuestion[];
  category?: QuizCategory;
  initialSubphase?: QuizSubphase;
}

interface PlayerMeta {
  id: string;
  name: string;
  avatar: string;
  color: string;
}

interface SubmittedAnswer {
  optionIndex: number;
  remainingRatio: number;
  answerTimeSeconds: number;
}

function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalizeDuration(value: number): QuizDurationOption {
  if (value <= 5) return 5;
  if (value >= 15) return 15;
  return 10;
}

export class QuizEngine {
  private readonly players: PlayerMeta[];
  private readonly activePlayerIds: Set<string>;
  private readonly scores: Record<string, number> = {};
  private readonly correctCounts: Record<string, number> = {};
  private questions: QuizQuestion[];
  private questionDuration: number;
  private readonly revealDuration: number;
  private readonly requestedRounds: number;
  private selectedCategory: QuizCategory;

  private roundIndex = 0;
  private subphase: QuizSubphase;
  private timeLeft: number;
  private answers = new Map<string, SubmittedAnswer>();
  private lastRoundAwards: Record<string, QuizAnswerAward> = {};
  private finished = false;
  private finalResult?: RoundResult;

  constructor(players: Player[], options: QuizEngineOptions = {}) {
    this.players = players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
    }));
    this.activePlayerIds = new Set(players.map((p) => p.id));

    for (const p of players) {
      this.scores[p.id] = 0;
      this.correctCounts[p.id] = 0;
    }

    this.questionDuration = options.questionDuration ?? 12;
    this.revealDuration = options.revealDuration ?? 3.5;
    this.selectedCategory = options.category ?? 'mixed';
    this.requestedRounds = options.totalRounds ?? 5;

    const pool = options.questions ? [...options.questions] : shuffle(QUIZ_QUESTIONS);
    const total = Math.max(1, Math.min(this.requestedRounds, pool.length));
    this.questions = pool.slice(0, total);

    this.subphase = options.initialSubphase ?? 'question';
    this.timeLeft = this.subphase === 'setup' ? this.questionDuration : this.questionDuration;
  }

  setCategory(category: QuizCategory): boolean {
    if (this.subphase !== 'setup' || this.finished) return false;
    if (!['math', 'general', 'flags', 'mixed'].includes(category)) return false;
    this.selectedCategory = category;
    return true;
  }

  setDuration(duration: QuizDurationOption): boolean {
    if (this.subphase !== 'setup' || this.finished) return false;
    if (duration !== 5 && duration !== 10 && duration !== 15) return false;
    this.questionDuration = duration;
    this.timeLeft = duration;
    return true;
  }

  startQuiz(): boolean {
    if (this.subphase !== 'setup' || this.finished) return false;
    this.questions = buildQuizQuestions(this.selectedCategory, this.requestedRounds);
    this.roundIndex = 0;
    this.subphase = 'question';
    this.timeLeft = this.questionDuration;
    this.answers.clear();
    this.lastRoundAwards = {};
    return true;
  }

  getCurrentCorrectIndex(): number | null {
    const q = this.questions[this.roundIndex];
    if (!q) return null;
    return q.correctIndex;
  }

  submitAnswer(playerId: string, optionIndex: number): boolean {
    if (this.finished || this.subphase !== 'question') return false;
    if (!this.activePlayerIds.has(playerId)) return false;
    if (this.answers.has(playerId)) return false;

    if (
      typeof optionIndex !== 'number' ||
      !Number.isInteger(optionIndex) ||
      optionIndex < 0 ||
      optionIndex > 3
    ) {
      return false;
    }

    const remainingRatio =
      this.questionDuration > 0
        ? Math.min(1, Math.max(0, this.timeLeft / this.questionDuration))
        : 0;
    const answerTimeSeconds = Number(Math.max(0.1, this.questionDuration - this.timeLeft).toFixed(1));

    this.answers.set(playerId, { optionIndex, remainingRatio, answerTimeSeconds });
    return true;
  }

  removePlayer(playerId: string): void {
    this.activePlayerIds.delete(playerId);
  }

  tick(dtSeconds: number): {
    state: QuizState;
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

    const events: string[] = [];

    if (this.subphase === 'setup') {
      // no-op: wait for startQuiz
    } else if (this.subphase === 'question') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);

      const allAnswered =
        this.activePlayerIds.size === 0 ||
        Array.from(this.activePlayerIds).every((id) => this.answers.has(id));

      if (allAnswered || this.timeLeft <= 0) {
        const hadAnyCorrect = this.enterReveal();
        events.push('reveal');
        events.push(hadAnyCorrect ? 'correct' : 'wrong');
      }
    } else {
      this.timeLeft = Math.max(0, this.timeLeft - dt);

      if (this.timeLeft <= 0) {
        if (this.roundIndex + 1 >= this.questions.length) {
          this.finished = true;
          this.finalResult = this.buildResults();
          events.push('win');
        } else {
          this.roundIndex += 1;
          this.subphase = 'question';
          this.timeLeft = this.questionDuration;
          this.answers.clear();
          this.lastRoundAwards = {};
        }
      }
    }

    return {
      state: this.getState(),
      finished: this.finished,
      result: this.finalResult,
      events,
    };
  }

  getState(): QuizState {
    const q = this.questions[this.roundIndex];
    return {
      gameId: 'quiz',
      subphase: this.subphase,
      round: this.roundIndex + 1,
      totalRounds: this.questions.length,
      category: q?.category ?? 'Quiz',
      question: q?.question ?? '',
      options: q ? ([...q.options] as [string, string, string, string]) : ['', '', '', ''],
      timeLeft: Number(this.timeLeft.toFixed(2)),
      duration:
        this.subphase === 'question' || this.subphase === 'setup'
          ? this.questionDuration
          : this.revealDuration,
      correctIndex: this.subphase === 'reveal' ? (q?.correctIndex ?? null) : null,
      answeredPlayerIds: Array.from(this.answers.keys()).filter((id) =>
        this.activePlayerIds.has(id),
      ),
      lastRoundAwards: { ...this.lastRoundAwards },
      scores: { ...this.scores },
      selectedCategory: this.selectedCategory,
      questionDuration: normalizeDuration(this.questionDuration),
      flagCode: q?.flagCode ?? null,
    };
  }

  private enterReveal(): boolean {
    const q = this.questions[this.roundIndex];
    const awards: Record<string, QuizAnswerAward> = {};
    let hadAnyCorrect = false;

    for (const [playerId, ans] of this.answers.entries()) {
      const correct = ans.optionIndex === q.correctIndex;
      const points = correct ? 50 + Math.round(50 * ans.remainingRatio) : 0;
      if (correct) {
        hadAnyCorrect = true;
        this.scores[playerId] = (this.scores[playerId] ?? 0) + points;
        this.correctCounts[playerId] = (this.correctCounts[playerId] ?? 0) + 1;
      }
      awards[playerId] = {
        optionIndex: ans.optionIndex,
        correct,
        points,
        answerTimeSeconds: ans.answerTimeSeconds,
      };
    }

    this.lastRoundAwards = awards;
    this.subphase = 'reveal';
    this.timeLeft = this.revealDuration;
    return hadAnyCorrect;
  }

  private buildResults(): RoundResult {
    const sorted = [...this.players].sort((a, b) => {
      const scoreDiff = (this.scores[b.id] ?? 0) - (this.scores[a.id] ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      return (this.correctCounts[b.id] ?? 0) - (this.correctCounts[a.id] ?? 0);
    });

    const deltas: Record<string, number> = {};
    const standings: RoundStanding[] = sorted.map((p, idx) => {
      const pts = this.scores[p.id] ?? 0;
      const correct = this.correctCounts[p.id] ?? 0;
      deltas[p.id] = pts;
      return {
        playerId: p.id,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        rank: idx + 1,
        pointsEarned: pts,
        detail: `${correct}/${this.questions.length} benar`,
      };
    });

    return {
      gameId: 'quiz',
      standings,
      deltas,
    };
  }
}
