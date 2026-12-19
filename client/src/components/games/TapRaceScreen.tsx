import type { TapRaceState } from '../../../../shared/types';

interface TapRaceScreenProps {
  roomCode: string;
  state: TapRaceState;
  muted: boolean;
  onToggleMute: () => void;
}

export function TapRaceScreen({
  roomCode,
  state,
  muted,
  onToggleMute,
}: TapRaceScreenProps) {
  const ranked = [...state.players].sort((a, b) => {
    if (a.finishRank !== null && b.finishRank !== null) {
      return a.finishRank - b.finishRank;
    }
    if (a.finishRank !== null) return -1;
    if (b.finishRank !== null) return 1;
    return b.progress - a.progress;
  });

  const liveRankMap = new Map(ranked.map((p, i) => [p.id, i + 1]));

  return (
    <div className="screen-shell">
      <header className="game-hud">
        <h1 className="game-hud-title" style={{ color: 'var(--emerald)' }}>
          🏎️ ADU CEPAT
        </h1>
        <span
          className={`pill ${state.firstFinishElapsed !== null ? 'pill-amber' : 'pill-emerald'}`}
          style={{ fontSize: '0.9rem', padding: '8px 18px' }}
        >
          {state.firstFinishElapsed !== null
            ? '🏁 GARIS FINIS TERCAPAI! SISA WAKTU AKHIR...'
            : `⏱️ SISA WAKTU ${Math.ceil(state.timeLeft)} DTK`}
        </span>
        <div className="screen-topbar-right">
          <span className="pill">ROOM: {roomCode}</span>
          <button type="button" className="btn btn-ghost" onClick={onToggleMute}>
            {muted ? '🔇 Suara: OFF' : '🔊 Suara: ON'}
          </button>
        </div>
      </header>

      <section className="panel-card" style={{ flex: 1 }}>
        <div className="panel-heading">
          <h2>Lintasan Balap Neon — Tap Secepat Mungkin di HP!</h2>
          <span className="pill pill-cyan">Target: 100% Finis</span>
        </div>

        <div className="race-tracks">
          {state.players.map((racer) => {
            const rank = liveRankMap.get(racer.id) ?? 1;
            const pct = Math.min(100, Math.max(0, racer.progress));
            const leftPos = 4 + pct * 0.9; // keeps token cleanly inside rail bounds
            const boosting = racer.boostActiveLeft > 0;

            return (
              <div key={racer.id} className="race-lane">
                <div className="race-lane-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      className={`pill ${rank === 1 ? 'pill-amber' : ''}`}
                      style={{ padding: '3px 10px' }}
                    >
                      #{rank}
                    </span>
                    <span style={{ color: racer.color }}>{racer.name}</span>
                    {boosting && (
                      <span className="pill pill-amber" style={{ padding: '2px 8px' }}>
                        ⚡ BOOST!
                      </span>
                    )}
                    {racer.finishRank !== null && (
                      <span className="pill pill-emerald" style={{ padding: '2px 8px' }}>
                        🏁 FINIS #{racer.finishRank} ({racer.finishTime?.toFixed(1)} dtk)
                      </span>
                    )}
                    {!racer.active && (
                      <span className="pill pill-danger" style={{ padding: '2px 8px' }}>
                        Terputus
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {Math.round(pct)}% • {racer.taps} tap
                  </div>
                </div>

                <div className="race-track-rail">
                  <div
                    className="race-track-fill"
                    style={{ width: `${pct}%`, background: racer.color }}
                  />
                  <div className="race-finish-line" />
                  <div
                    className={`race-racer-token ${boosting ? 'boosting' : ''}`}
                    style={{ left: `${leftPos}%`, background: racer.color }}
                  >
                    {racer.avatar}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
