import { MIN_PLAYERS } from '../../../../shared/constants';
import type { Player, RoomState, RoundResult } from '../../../../shared/types';
import '../../styles/sumo3d-mobile.css';
import '../../styles/quiz-mobile.css';

interface ResultsControllerProps {
  room: RoomState;
  me: Player;
  results: RoundResult | null;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
  onBackToRemote?: () => void;
}

export function ResultsController({
  room,
  me,
  results,
  onPlayAgain,
  onReturnToLobby,
  onBackToRemote,
}: ResultsControllerProps) {
  const host = room.players.find((p) => p.isHost);
  const canPlayAgain = room.players.length >= MIN_PLAYERS;
  const myStanding = results?.standings.find((s) => s.playerId === me.id);

  const sessionRank = useMemoSessionRank(results, me.id, me.score);

  if (results?.gameId === 'sumo') {
    const hasNextRound = (results.round ?? 1) < (results.totalRounds ?? 1);
    const primaryLabel = hasNextRound
      ? 'Lanjut ke Ronde ' + ((results.round ?? 1) + 1)
      : 'Main Lagi (Ronde 1)';

    return (
      <div className="sumo-results-shell">
        <header className="sumo-topbar">
          {onBackToRemote ? (
            <button
              type="button"
              className="sumo-remote-btn"
              onClick={onBackToRemote}
            >
              Remote
            </button>
          ) : (
            <span />
          )}
          <span className="sumo-topbar-title">
            SUMO ARENA 3D • HASIL R{results.round ?? 1}
          </span>
          <span className="sumo-pill sumo-pill--gold">ROOM {room.code}</span>
        </header>

        <section className="sumo-results-card">
          <span
            className={
              myStanding?.rank === 1
                ? 'sumo-rank-pill sumo-rank-pill--gold'
                : 'sumo-rank-pill sumo-rank-pill--dark'
            }
          >
            {myStanding?.rank === 1
              ? 'JUARA #1 RONDE INI!'
              : 'PERINGKAT #' + (myStanding?.rank ?? '-')}
          </span>
          <div className="sumo-score-readout">
            +{myStanding?.pointsEarned ?? 0} pts
          </div>
          <p className="sumo-score-sub">
            Total Skor Sesi: {me.score} pts (Peringkat #{sessionRank})
          </p>
        </section>

        <section className="sumo-host-section">
          <div className="sumo-host-label">
            KONTROL HOST ({(host?.name ?? 'HOST').toUpperCase()})
          </div>
          {me.isHost ? (
            <>
              <button
                type="button"
                className="sumo-btn sumo-btn--crimson"
                onClick={onPlayAgain}
                disabled={!canPlayAgain}
              >
                {primaryLabel}
              </button>
              <button
                type="button"
                className="sumo-btn sumo-btn--dark"
                onClick={onReturnToLobby}
              >
                Kembali ke Remote (Ganti Game)
              </button>
              {!canPlayAgain && (
                <div className="sumo-footer-line">
                  Butuh minimal {MIN_PLAYERS} pemain untuk melanjutkan.
                </div>
              )}
            </>
          ) : (
            <div className="sumo-footer-line">
              Menunggu {host?.name ?? 'Host'} (Host) memilih aksi berikutnya...
            </div>
          )}
        </section>

        <footer className="sumo-footer-line">
          Semua layar otomatis mengikuti pilihan Host
        </footer>
      </div>
    );
  }

  if (results?.gameId === 'quiz') {
    return (
      <div className="qm-shell qm-shell--final">
        <header className="qm-topbar">
          <span className="qm-topbar-title qm-topbar-title--left">KUIS KILAT • HASIL AKHIR</span>
          <span className="qm-pill">ROOM {room.code}</span>
        </header>

        <section className="qm-result-card qm-result-card--final">
          <span className={`qm-result-pill ${myStanding?.rank === 1 ? 'is-correct' : 'is-neutral'}`}>
            {myStanding?.rank === 1 ? 'JUARA #1 KUIS!' : `PERINGKAT #${myStanding?.rank ?? '-'}`}
          </span>
          <div className="qm-result-score">+{myStanding?.pointsEarned ?? 0} pts</div>
          <div className="qm-result-meta">
            {myStanding?.detail ?? ''} • Total {me.score} pts
          </div>
        </section>

        {me.isHost ? (
          <section className="qm-host-actions">
            <button
              type="button"
              className="qm-btn-primary"
              onClick={onPlayAgain}
              disabled={!canPlayAgain}
            >
              MAIN LAGI
            </button>
            <button type="button" className="qm-btn-secondary" onClick={onReturnToLobby}>
              GANTI GAME
            </button>
            {!canPlayAgain && (
              <div className="qm-footer">Butuh minimal {MIN_PLAYERS} pemain.</div>
            )}
          </section>
        ) : (
          <div className="qm-wait-card">
            <div className="qm-wait-text">Menunggu Host...</div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="play-shell" style={{ justifyContent: 'space-between' }}>
      <header className="play-topbar">
        {onBackToRemote && (
          <button type="button" className="btn btn-indigo" onClick={onBackToRemote}>
            Remote
          </button>
        )}
        <span style={{ fontWeight: 900, color: 'var(--amber)', flex: 1, textAlign: 'center' }}>🎉 HASIL RONDE</span>
        <span className="pill">ROOM {room.code}</span>
      </header>

      <section
        className="panel-card"
        style={{
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          padding: '28px 20px',
        }}
      >
        <div
          className="avatar-circle"
          style={{ background: me.color, width: 72, height: 72, fontSize: '2.2rem' }}
        >
          {me.avatar}
        </div>
        <h2 style={{ margin: 0, fontSize: '1.45rem' }}>{me.name}</h2>

        {myStanding ? (
          <>
            <span className="pill pill-amber" style={{ fontSize: '1rem', padding: '8px 18px' }}>
              Peringkat #{myStanding.rank} • +{myStanding.pointsEarned} pts
            </span>
            {myStanding.detail && (
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {myStanding.detail}
              </p>
            )}
          </>
        ) : null}

        <div
          style={{
            marginTop: 6,
            fontSize: '1.1rem',
            fontWeight: 900,
            color: 'var(--cyan)',
          }}
        >
          Total Skor Sesi: {me.score} pts
        </div>
      </section>

      {me.isHost ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            className="btn btn-emerald"
            style={{ width: '100%', padding: '15px', fontSize: '1.05rem' }}
            disabled={!canPlayAgain}
            onClick={onPlayAgain}
          >
            🔁 Main Lagi
          </button>
          <button
            type="button"
            className="btn btn-sky"
            style={{ width: '100%', padding: '14px', fontSize: '1rem' }}
            onClick={onReturnToLobby}
          >
            🎮 Ganti Game (Lobi)
          </button>
          {!canPlayAgain && (
            <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--amber)' }}>
              Butuh minimal {MIN_PLAYERS} pemain untuk Main Lagi.
            </div>
          )}
        </div>
      ) : (
        <div className="panel-card" style={{ textAlign: 'center', fontSize: '0.9rem' }}>
          Menunggu <strong>{host?.name ?? 'Host'}</strong> (Host) memilih Main Lagi atau
          kembali ke lobi...
        </div>
      )}
    </div>
  );
}

function useMemoSessionRank(
  results: RoundResult | null,
  meId: string,
  sessionScore: number,
): number {
  const standings = results?.standings ?? [];
  let rank = 1;
  for (const s of standings) {
    const total = s.totalScore ?? sessionScore;
    if (s.playerId !== meId && total > sessionScore) rank += 1;
  }
  return rank;
}

