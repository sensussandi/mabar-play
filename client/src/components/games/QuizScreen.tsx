import type { Player, QuizState } from '../../../../shared/types';

interface QuizScreenProps {
  roomCode: string;
  state: QuizState;
  players: Player[];
  muted: boolean;
  onToggleMute: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizScreen({
  roomCode,
  state,
  players,
  muted,
  onToggleMute,
}: QuizScreenProps) {
  const ratio =
    state.duration > 0 ? Math.min(100, Math.max(0, (state.timeLeft / state.duration) * 100)) : 0;
  const answeredSet = new Set(state.answeredPlayerIds);

  return (
    <div className="screen-shell">
      <header className="game-hud">
        <h1 className="game-hud-title" style={{ color: 'var(--amber)' }}>
          ⚡ KUIS KILAT
        </h1>
        <span className="pill pill-amber" style={{ fontSize: '0.9rem', padding: '8px 18px' }}>
          SOAL {state.round} / {state.totalRounds} • {state.category.toUpperCase()}
        </span>
        <div className="screen-topbar-right">
          <span
            className={`pill ${state.timeLeft <= 3 && state.subphase === 'question' ? 'pill-danger' : 'pill-cyan'}`}
            style={{ fontSize: '0.95rem' }}
          >
            ⏱️ {Math.ceil(state.timeLeft)} dtk
          </span>
          <span className="pill">ROOM: {roomCode}</span>
          <button type="button" className="btn btn-ghost" onClick={onToggleMute}>
            {muted ? '🔇 Suara: OFF' : '🔊 Suara: ON'}
          </button>
        </div>
      </header>

      <div className="quiz-screen-wrap">
        <div className="timer-bar-track">
          <div className="timer-bar-fill" style={{ width: `${ratio}%` }} />
        </div>

        <section className="panel-card quiz-question-card">
          <span
            className={`pill ${state.subphase === 'reveal' ? 'pill-emerald' : 'pill-cyan'}`}
          >
            {state.subphase === 'reveal'
              ? 'JAWABAN BENAR TERUNGKAP!'
              : `PILIH JAWABAN DI HP! (${state.answeredPlayerIds.length}/${players.length} menjawab)`}
          </span>
          <h2 className="quiz-question-text">{state.question}</h2>
        </section>

        <section className="quiz-options-grid">
          {state.options.map((opt, idx) => {
            const isReveal = state.subphase === 'reveal';
            const isCorrect = isReveal && state.correctIndex === idx;
            const isDimmed = isReveal && state.correctIndex !== idx;
            return (
              <div
                key={idx}
                className={`quiz-option-tile opt-${idx} ${isCorrect ? 'is-correct' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
              >
                <span className="quiz-option-letter">{LETTERS[idx]}</span>
                <span>{opt}</span>
                {isCorrect && (
                  <span style={{ marginLeft: 'auto', fontSize: '1.5rem' }}>✓</span>
                )}
              </div>
            );
          })}
        </section>

        <section className="panel-card">
          <div className="players-grid">
            {players.map((p) => {
              const answered = answeredSet.has(p.id);
              const award = state.lastRoundAwards[p.id];
              const matchScore = state.scores[p.id] ?? 0;

              let statusText = 'Berpikir...';
              let statusColor = 'var(--text-secondary)';
              if (state.subphase === 'reveal') {
                if (award?.correct) {
                  statusText = `✓ Benar (+${award.points})`;
                  statusColor = 'var(--emerald)';
                } else if (award) {
                  statusText = `✕ Salah (${LETTERS[award.optionIndex]})`;
                  statusColor = '#fca5a5';
                } else {
                  statusText = 'Waktu habis';
                  statusColor = 'var(--text-secondary)';
                }
              } else if (answered) {
                statusText = '✓ Sudah jawab';
                statusColor = 'var(--cyan)';
              }

              return (
                <div key={p.id} className="player-tile" style={{ padding: '12px 10px' }}>
                  <div
                    className="avatar-circle"
                    style={{ background: p.color, width: 42, height: 42, fontSize: '1.35rem' }}
                  >
                    {p.avatar}
                  </div>
                  <div className="player-tile-name">{p.name}</div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: statusColor }}>
                    {statusText}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--amber)', fontWeight: 700 }}>
                    Skor Kuis: {matchScore}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
