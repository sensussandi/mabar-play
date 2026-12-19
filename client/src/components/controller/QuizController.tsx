import { useEffect, useState } from 'react';
import type { Player, QuizState } from '../../../../shared/types';

interface QuizControllerProps {
  me: Player;
  state: QuizState;
  onAnswer: (optionIndex: number) => void;
  onBackToRemote?: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizController({ me, state, onAnswer, onBackToRemote }: QuizControllerProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  // Reset local selection whenever a new question round starts
  useEffect(() => {
    setSelectedIndex(null);
  }, [state.round]);

  const alreadyAnswered =
    selectedIndex !== null || state.answeredPlayerIds.includes(me.id);
  const myAward = state.lastRoundAwards[me.id];
  const isReveal = state.subphase === 'reveal';

  const handleChoose = (idx: number) => {
    if (alreadyAnswered || isReveal) return;
    setSelectedIndex(idx);
    onAnswer(idx);
  };

  return (
    <div className="play-shell">
      <header className="play-topbar">
        {onBackToRemote && (
          <button type="button" className="btn btn-indigo" onClick={onBackToRemote}>
            ← Remote
          </button>
        )}
        <span style={{ fontWeight: 900, color: 'var(--amber)', flex: 1, textAlign: 'center' }}>
          KUIS KILAT • SOAL {state.round}/{state.totalRounds}
        </span>
        <span className="pill pill-cyan">⏱️ {Math.ceil(state.timeLeft)}d</span>
      </header>

      <div
        style={{
          textAlign: 'center',
          fontSize: '0.88rem',
          color: 'var(--text-secondary)',
          fontWeight: 700,
        }}
      >
        {isReveal
          ? myAward?.correct
            ? `🎉 Benar! Kamu dapat +${myAward.points} poin!`
            : myAward
              ? `😅 Kurang tepat! Jawaban benar: ${state.correctIndex !== null ? LETTERS[state.correctIndex] : '-'}`
              : `⏱️ Waktu habis! Jawaban benar: ${state.correctIndex !== null ? LETTERS[state.correctIndex] : '-'}`
          : alreadyAnswered
            ? '✓ Jawaban terkunci! Menunggu pemain lain...'
            : 'Lihat soal di layar utama lalu pilih jawaban tercepat!'}
      </div>

      <div className="quiz-pad-grid">
        {LETTERS.map((letter, idx) => {
          const isChosen =
            selectedIndex === idx || myAward?.optionIndex === idx;
          const isCorrectHighlight = isReveal && state.correctIndex === idx;
          return (
            <button
              key={letter}
              type="button"
              className={`quiz-pad-btn opt-${idx} ${isChosen || isCorrectHighlight ? 'chosen' : ''}`}
              disabled={alreadyAnswered || isReveal}
              onClick={() => handleChoose(idx)}
            >
              <span>{letter}</span>
              {isCorrectHighlight && (
                <span style={{ fontSize: '0.9rem', fontWeight: 800 }}>BENAR ✓</span>
              )}
            </button>
          );
        })}
      </div>

      <footer
        style={{
          textAlign: 'center',
          fontSize: '0.82rem',
          fontWeight: 700,
          color: 'var(--text-secondary)',
        }}
      >
        {me.avatar} {me.name} • Skor Kuis: {state.scores[me.id] ?? 0} pts
      </footer>
    </div>
  );
}
