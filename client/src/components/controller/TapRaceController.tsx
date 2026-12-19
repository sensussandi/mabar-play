import type { Player, TapRaceState } from '../../../../shared/types';

interface TapRaceControllerProps {
  me: Player;
  state: TapRaceState;
  onTap: () => void;
  onBoost: () => void;
  onBackToRemote?: () => void;
}

export function TapRaceController({
  me,
  state,
  onTap,
  onBoost,
  onBackToRemote,
}: TapRaceControllerProps) {
  const myRacer = state.players.find((p) => p.id === me.id);
  const progress = Math.min(100, Math.max(0, myRacer?.progress ?? 0));
  const finished = myRacer?.finishRank !== null && myRacer?.finishRank !== undefined;
  const cooldown = myRacer?.boostCooldownLeft ?? 0;
  const boostReady = cooldown <= 0 && !finished;

  const ranked = [...state.players].sort((a, b) => {
    if (a.finishRank !== null && b.finishRank !== null) {
      return a.finishRank - b.finishRank;
    }
    if (a.finishRank !== null) return -1;
    if (b.finishRank !== null) return 1;
    return b.progress - a.progress;
  });
  const rank = ranked.findIndex((p) => p.id === me.id) + 1;

  return (
    <div className="play-shell">
      <header className="play-topbar">
        {onBackToRemote && (
          <button type="button" className="btn btn-indigo" onClick={onBackToRemote}>
            ← Remote
          </button>
        )}
        <span style={{ fontWeight: 900, color: 'var(--emerald)', flex: 1, textAlign: 'center' }}>ADU CEPAT</span>
        <span style={{ fontWeight: 900, color: 'var(--cyan)', fontSize: '0.86rem' }}>
          POSISI #{rank || 1} • {Math.round(progress)}%
        </span>
      </header>

      <div className="timer-bar-track" style={{ height: 10 }}>
        <div
          className="timer-bar-fill"
          style={{ width: `${progress}%`, background: 'var(--emerald)' }}
        />
      </div>

      <div className="tap-stage">
        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
          {finished
            ? `🏁 Kamu finis di posisi #${myRacer?.finishRank}!`
            : `Tap: ${myRacer?.taps ?? 0} • Sisa waktu ${Math.ceil(state.timeLeft)} dtk`}
        </div>

        <button
          type="button"
          className="tap-circle-btn"
          disabled={finished}
          onPointerDown={(e) => {
            e.preventDefault();
            if (!finished) onTap();
          }}
        >
          {finished ? (
            'FINIS! 🏁'
          ) : (
            <>
              TAP
              <br />
              CEPAT!
            </>
          )}
        </button>

        <div className="boost-btn-wrap">
          <button
            type="button"
            className="btn btn-amber boost-btn"
            disabled={!boostReady}
            onPointerDown={(e) => {
              e.preventDefault();
              if (boostReady) onBoost();
            }}
          >
            {boostReady
              ? '⚡ BOOST SIAP! (+10%)'
              : finished
                ? '🏁 BALAPAN SELESAI'
                : `⚡ BOOST COOLDOWN (${cooldown.toFixed(1)} dtk)`}
          </button>
        </div>
      </div>
    </div>
  );
}
