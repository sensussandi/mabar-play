import { useEffect, useMemo, useState } from 'react';
import type { Player, QuizCategory, QuizDurationOption, QuizState } from '../../../../shared/types';
import '../../styles/quiz-mobile.css';

interface QuizControllerProps {
  roomCode: string;
  me: Player;
  state: QuizState;
  onAnswer: (optionIndex: number) => void;
  onSelectCategory: (category: QuizCategory) => void;
  onSelectDuration: (duration: QuizDurationOption) => void;
  onStartQuiz: () => void;
  onBackToRemote?: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

const CATEGORIES: { value: QuizCategory; label: string }[] = [
  { value: 'math', label: 'Matematika' },
  { value: 'general', label: 'Pengetahuan Umum' },
  { value: 'flags', label: 'Tebak Bendera' },
  { value: 'mixed', label: 'Campuran' },
];

const DURATIONS: QuizDurationOption[] = [5, 10, 15];

function ShapeIcon({ index }: { index: number }) {
  const common = { width: 56, height: 56, viewBox: '0 0 56 56', fill: 'none' as const, 'aria-hidden': true };
  if (index === 0) {
    return (
      <svg {...common}>
        <polygon points="28,8 48,44 8,44" fill="#FAF3E8" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg {...common}>
        <polygon points="28,6 50,28 28,50 6,28" fill="#FAF3E8" />
      </svg>
    );
  }
  if (index === 2) {
    return (
      <svg {...common}>
        <circle cx="28" cy="28" r="20" fill="#FAF3E8" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="10" y="10" width="36" height="36" rx="4" fill="#FAF3E8" />
    </svg>
  );
}

export function QuizController({
  roomCode,
  me,
  state,
  onAnswer,
  onSelectCategory,
  onSelectDuration,
  onStartQuiz,
  onBackToRemote,
}: QuizControllerProps) {
  const [lockedIndex, setLockedIndex] = useState<number | null>(null);

  useEffect(() => {
    setLockedIndex(null);
  }, [state.round]);

  const alreadyAnswered = lockedIndex !== null || state.answeredPlayerIds.includes(me.id);
  const myAward = state.lastRoundAwards[me.id];
  const myTotal = state.scores[me.id] ?? 0;

  const myRank = useMemo(() => {
    const entries = Object.entries(state.scores).sort((a, b) => b[1] - a[1]);
    const pos = entries.findIndex(([id]) => id === me.id);
    return pos >= 0 ? pos + 1 : entries.length + 1;
  }, [state.scores, me.id]);

  const handleChoose = (idx: number) => {
    if (alreadyAnswered || state.subphase !== 'question') return;
    setLockedIndex(idx);
    onAnswer(idx);
  };

  if (state.subphase === 'setup') {
    return (
      <div className="qm-shell qm-shell--setup">
        <header className="qm-topbar">
          {onBackToRemote ? (
            <button type="button" className="qm-btn-ghost" onClick={onBackToRemote}>
              Remote
            </button>
          ) : (
            <span className="qm-topbar-spacer" />
          )}
          <span className="qm-topbar-title">PILIH KUIS</span>
          <span className="qm-pill">ROOM {roomCode}</span>
        </header>

        {me.isHost ? (
          <div className="qm-setup-body">
            <section className="qm-setup-section">
              <div className="qm-label">KATEGORI</div>
              <div className="qm-cat-grid">
                {CATEGORIES.map((cat) => {
                  const active = state.selectedCategory === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      className={`qm-cat-btn${active ? ' is-active' : ''}`}
                      onClick={() => onSelectCategory(cat.value)}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="qm-setup-section">
              <div className="qm-label">WAKTU</div>
              <div className="qm-dur-grid">
                {DURATIONS.map((dur) => {
                  const active = state.questionDuration === dur;
                  return (
                    <button
                      key={dur}
                      type="button"
                      className={`qm-dur-btn${active ? ' is-active' : ''}`}
                      onClick={() => onSelectDuration(dur)}
                    >
                      {dur} Detik
                    </button>
                  );
                })}
              </div>
            </section>

            <button type="button" className="qm-btn-primary" onClick={onStartQuiz}>
              MULAI KUIS
            </button>
          </div>
        ) : (
          <div className="qm-wait-card">
            <div className="qm-wait-text">Menunggu Host Memilih Kuis...</div>
          </div>
        )}
      </div>
    );
  }

  if (state.subphase === 'question') {
    return (
      <div className="qm-shell qm-shell--question">
        <header className="qm-topbar">
          {onBackToRemote ? (
            <button type="button" className="qm-btn-ghost" onClick={onBackToRemote}>
              Remote
            </button>
          ) : (
            <span className="qm-topbar-spacer" />
          )}
          <span className="qm-topbar-title">
            SOAL {state.round} / {state.totalRounds}
          </span>
          <span className="qm-timer-pill">{Math.ceil(state.timeLeft)}d</span>
        </header>

        <div className="qm-pad-grid">
          {LETTERS.map((letter, idx) => {
            const isLocked = lockedIndex === idx || myAward?.optionIndex === idx;
            const dimmed = alreadyAnswered && !isLocked;
            return (
              <button
                key={letter}
                type="button"
                className={`qm-pad qm-pad--${idx}${isLocked ? ' is-locked' : ''}${dimmed ? ' is-dimmed' : ''}`}
                disabled={alreadyAnswered}
                onClick={() => handleChoose(idx)}
              >
                <span className="qm-pad-shape">
                  <ShapeIcon index={idx} />
                </span>
                <span className="qm-pad-letter">{letter}</span>
              </button>
            );
          })}
        </div>

        <footer className="qm-footer">
          {me.name}
          {me.isHost ? ' (Host)' : ''} • Total Skor: {myTotal} pts
        </footer>
      </div>
    );
  }

  // reveal
  const isCorrect = !!myAward?.correct;
  const correctLetter =
    state.correctIndex !== null && state.correctIndex >= 0
      ? LETTERS[state.correctIndex as 0 | 1 | 2 | 3]
      : '-';
  const statusLabel = isCorrect
    ? `JAWABAN BENAR! (${correctLetter})`
    : myAward
      ? 'KURANG TEPAT'
      : 'WAKTU HABIS';

  return (
    <div className="qm-shell qm-shell--reveal">
      <header className="qm-topbar">
        <span className="qm-topbar-title qm-topbar-title--left">
          KUIS KILAT • HASIL SOAL {state.round}
        </span>
        <span className="qm-pill">ROOM {roomCode}</span>
      </header>

      <section className="qm-result-card">
        <span className={`qm-result-pill ${isCorrect ? 'is-correct' : 'is-wrong'}`}>{statusLabel}</span>
        <div className={`qm-result-score ${isCorrect ? 'is-correct' : ''}`}>+{myAward?.points ?? 0} pts</div>
        <div className="qm-result-meta">
          {myAward?.answerTimeSeconds ? `${myAward.answerTimeSeconds}d • ` : ''}#{myRank} ({myTotal} pts)
        </div>
      </section>

      <footer className="qm-footer qm-footer--reveal">
        Soal berikutnya dalam {Math.max(1, Math.ceil(state.timeLeft))}d...
      </footer>
    </div>
  );
}
