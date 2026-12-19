import type { Player, QuizCategory, QuizDurationOption, QuizState } from '../../../../shared/types';
import { FlagSvg } from './FlagSvg';
import '../../styles/quiz-obsidian.css';

interface QuizScreenProps {
  roomCode: string;
  state: QuizState;
  players: Player[];
  muted: boolean;
  onToggleMute: () => void;
  onSelectCategory: (category: QuizCategory) => void;
  onSelectDuration: (duration: QuizDurationOption) => void;
  onStartQuiz: () => void;
  onReturnToLibrary: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

const OPTION_STYLES = [
  { bg: '#DC2626', glow: '#7F1D1D' },
  { bg: '#2563EB', glow: '#1E3A8A' },
  { bg: '#F59E0B', glow: '#92400E' },
  { bg: '#16A34A', glow: '#14532D' },
] as const;

function OptionShape({ index, size = 22 }: { index: number; size?: number }) {
  const white = '#FFFFFF';
  switch (index) {
    case 0:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="12,3 22,21 2,21" fill="none" stroke={white} strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case 1:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke={white} strokeWidth="2.4" strokeLinejoin="round" transform="rotate(45 12 12)" />
        </svg>
      );
    case 2:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke={white} strokeWidth="2.4" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke={white} strokeWidth="2.4" />
        </svg>
      );
  }
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      {muted ? (
        <>
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 5a9 9 0 0 1 0 14" />
        </>
      )}
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

const CATEGORIES: { key: QuizCategory; pill: string; pillColor: string; name: string }[] = [
  { key: 'math', pill: '+ − × ÷', pillColor: '#DC2626', name: 'Matematika' },
  { key: 'general', pill: 'UMUM', pillColor: '#2563EB', name: 'Pengetahuan Umum' },
  { key: 'flags', pill: 'BENDERA', pillColor: '#F59E0B', name: 'Tebak Bendera' },
  { key: 'mixed', pill: 'SEMUA 3', pillColor: '#16A34A', name: 'Campuran (Semua)' },
];

const DURATIONS: QuizDurationOption[] = [5, 10, 15];

export function QuizScreen({
  roomCode,
  state,
  players,
  muted,
  onToggleMute,
  onSelectCategory,
  onSelectDuration,
  onStartQuiz,
  onReturnToLibrary,
}: QuizScreenProps) {
  return (
    <div className="quiz-obsidian-shell">
      {state.subphase === 'setup' ? (
        <SetupPhase
          roomCode={roomCode}
          players={players}
          muted={muted}
          onToggleMute={onToggleMute}
          onSelectCategory={onSelectCategory}
          onSelectDuration={onSelectDuration}
          onStartQuiz={onStartQuiz}
          onReturnToLibrary={onReturnToLibrary}
          state={state}
        />
      ) : (
        <QuestionRevealPhase
          state={state}
          players={players}
          muted={muted}
          onToggleMute={onToggleMute}
        />
      )}
    </div>
  );
}

function setupTopbar({
  roomCode,
  players,
  muted,
  onToggleMute,
  onReturnToLibrary,
}: {
  roomCode: string;
  players: Player[];
  muted: boolean;
  onToggleMute: () => void;
  onReturnToLibrary: () => void;
}) {
  return (
    <header className="quiz-topbar">
      <button type="button" className="qz-btn qz-btn-ghost" onClick={onReturnToLibrary}>
        <BackIcon />
        Kembali ke Library
      </button>
      <div className="quiz-brand-label">KUIS KILAT</div>
      <div className="quiz-topbar-right">
        <span className="qz-pill qz-pill-amber">ROOM: {roomCode}</span>
        <span className="qz-pill qz-pill-emerald">{players.length} PEMAIN SIAP</span>
        <button type="button" className="qz-btn qz-btn-icon" onClick={onToggleMute} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}>
          <SpeakerIcon muted={muted} />
        </button>
      </div>
    </header>
  );
}

function SetupPhase({
  roomCode,
  players,
  muted,
  onToggleMute,
  onSelectCategory,
  onSelectDuration,
  onStartQuiz,
  onReturnToLibrary,
  state,
}: {
  roomCode: string;
  players: Player[];
  muted: boolean;
  onToggleMute: () => void;
  onSelectCategory: (category: QuizCategory) => void;
  onSelectDuration: (duration: QuizDurationOption) => void;
  onStartQuiz: () => void;
  onReturnToLibrary: () => void;
  state: QuizState;
}) {
  return (
    <>
      {setupTopbar({ roomCode, players, muted, onToggleMute, onReturnToLibrary })}
      <main className="quiz-setup-body">
        <h1 className="quiz-setup-title">PILIH KUIS</h1>

        <div className="quiz-label">KATEGORI</div>
        <div className="quiz-card-row quiz-card-row--4">
          {CATEGORIES.map((cat) => {
            const active = state.selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                className={`quiz-select-card ${active ? 'quiz-select-card--active' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectCategory(cat.key)}
              >
                <span className="quiz-icon-pill" style={{ background: cat.pillColor }}>
                  {cat.pill}
                </span>
                <span className="quiz-card-name">{cat.name}</span>
              </button>
            );
          })}
        </div>

        <div className="quiz-label">WAKTU PER SOAL</div>
        <div className="quiz-card-row quiz-card-row--3">
          {DURATIONS.map((d) => {
            const active = state.questionDuration === d;
            return (
              <button
                key={d}
                type="button"
                className={`quiz-dur-card ${active ? 'quiz-dur-card--active' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectDuration(d)}
              >
                {d} Detik
              </button>
            );
          })}
        </div>

        <div className="quiz-start-wrap">
          <button type="button" className="qz-btn qz-cta" onClick={onStartQuiz}>
            MULAI KUIS
          </button>
        </div>
      </main>
    </>
  );
}

function TimerRing({ timeLeft, duration, low }: { timeLeft: number; duration: number; low: boolean }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const ratio = duration > 0 ? Math.min(1, Math.max(0, timeLeft / duration)) : 0;
  return (
    <div className={`quiz-timer-ring ${low ? 'quiz-timer-ring--low' : ''}`}>
      <svg width="86" height="86" viewBox="0 0 86 86" aria-hidden="true">
        <circle cx="43" cy="43" r={r} fill="none" stroke="#3B2F26" strokeWidth="7" />
        <circle
          cx="43"
          cy="43"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          transform="rotate(-90 43 43)"
        />
      </svg>
      <span className="quiz-timer-text">{Math.ceil(timeLeft).toString().padStart(2, '0')}</span>
    </div>
  );
}

function QuestionRevealPhase({
  state,
  players,
  muted,
  onToggleMute,
}: {
  state: QuizState;
  players: Player[];
  muted: boolean;
  onToggleMute: () => void;
}) {
  const isReveal = state.subphase === 'reveal';
  const low = !isReveal && state.timeLeft <= 3;
  const ratio = state.duration > 0 ? Math.min(100, Math.max(0, (state.timeLeft / state.duration) * 100)) : 0;

  return (
    <>
      <header className="quiz-topbar quiz-topbar--hud">
        <div className="quiz-hud-left">
          <span className="quiz-hud-round">SOAL {state.round} / {state.totalRounds}</span>
          <span className="qz-pill qz-pill-amber quiz-hud-cat">{state.category.toUpperCase()}</span>
        </div>
        <TimerRing timeLeft={state.timeLeft} duration={state.duration} low={low} />
        <div className="quiz-hud-right">
          <span className="quiz-hud-answered">
            {state.answeredPlayerIds.length} / {players.length} Sudah Menjawab
          </span>
          <button type="button" className="qz-btn qz-btn-icon" onClick={onToggleMute} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}>
            <SpeakerIcon muted={muted} />
          </button>
        </div>
      </header>

      <div className="quiz-countdown-track">
        <div className="quiz-countdown-fill" style={{ width: `${ratio}%` }} />
      </div>

      <main className="quiz-play-body">
        {isReveal ? (
          <RevealContent state={state} players={players} />
        ) : (
          <QuestionContent state={state} />
        )}
      </main>
    </>
  );
}

function QuestionContent({ state }: { state: QuizState }) {
  return (
    <>
      <section className="quiz-question-card">
        {state.flagCode ? (
          <div className="quiz-question-flag-row">
            <FlagSvg code={state.flagCode} width={240} />
            <h2 className="quiz-question-huge">Negara apakah ini?</h2>
          </div>
        ) : (
          <h2 className="quiz-question-text">{state.question}</h2>
        )}
      </section>

      <section className="quiz-answers-grid">
        {state.options.map((opt, idx) => (
          <div key={idx} className={`quiz-answer-card`} style={{ background: OPTION_STYLES[idx].bg, boxShadow: `0 6px 0 ${OPTION_STYLES[idx].glow}` }}>
            <span className="quiz-answer-letter">
              <OptionShape index={idx} />
              {LETTERS[idx]}
            </span>
            <span className="quiz-answer-text">{opt}</span>
          </div>
        ))}
      </section>
    </>
  );
}

function RevealContent({ state, players }: { state: QuizState; players: Player[] }) {
  const ci = state.correctIndex ?? 0;
  const correctOptionText = state.options[ci] ?? '';
  const letter = LETTERS[ci];
  const isFinal = state.round >= state.totalRounds;

  const ranked = [...players]
    .map((p) => ({ p, total: state.scores[p.id] ?? 0 }))
    .sort((a, b) => b.total - a.total);

  return (
    <>
      <div className="qz-pill qz-pill-emerald quiz-reveal-pill">
        JAWABAN BENAR • SOAL {state.round} / {state.totalRounds}
      </div>

      <h2 className="quiz-reveal-headline">
        <span className="quiz-reveal-shape" style={{ background: OPTION_STYLES[ci].bg }}>
          <OptionShape index={ci} size={30} />
        </span>
        {letter}. {correctOptionText} — BENAR!
      </h2>

      <section className="quiz-klasemen">
        {ranked.map(({ p, total }, idx) => {
          const award = state.lastRoundAwards[p.id];
          const isTop = idx === 0;
          let detail: string;
          if (award?.correct) {
            detail = `Jawab dalam ${award.answerTimeSeconds} detik`;
          } else if (award) {
            detail = `Jawaban Salah (Pilih ${LETTERS[award.optionIndex]})`;
          } else {
            detail = 'Tidak Menjawab';
          }
          const points = award?.correct ? award.points : 0;
          return (
            <div key={p.id} className={`quiz-klasemen-row ${isTop ? 'quiz-klasemen-row--top' : ''}`}>
              <div className="quiz-klasemen-left">
                <span className="quiz-klasemen-rank">{idx + 1}</span>
                <span className="quiz-klasemen-name">
                  {p.name}
                  {p.isHost ? ' (Host)' : ''}
                </span>
                <span className="quiz-klasemen-detail">{detail}</span>
              </div>
              <div className="quiz-klasemen-right">
                {points > 0 && <span className="quiz-pts">+{points} pts</span>}
                <span className="quiz-total">Total {total}</span>
              </div>
            </div>
          );
        })}
      </section>

      <div className={`qz-pill qz-pill-amber quiz-next-pill ${isFinal ? 'quiz-next-pill--final' : ''}`}>
        {isFinal ? `HASIL AKHIR: ${state.scores[ranked[0]?.p.id ?? ''] ?? 0} pts tertinggi` : `SOAL BERIKUTNYA: ${Math.max(1, Math.ceil(state.timeLeft))}d`}
      </div>
    </>
  );
}