import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import type { Player, SumoMode, SumoState } from '../../../../shared/types';
import '../../styles/sumo3d-mobile.css';

interface SumoControllerProps {
  roomCode: string;
  me: Player;
  state: SumoState;
  onInput: (dx: number, dy: number) => void;
  onDash: () => void;
  onSelectMode: (mode: SumoMode) => void;
  onStartRound: () => void;
  onBackToRemote?: () => void;
}

const MAX_KNOB_OFFSET = 76;

export function SumoController({
  roomCode,
  me,
  state,
  onInput,
  onDash,
  onSelectMode,
  onStartRound,
  onBackToRemote,
}: SumoControllerProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const vectorRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [selectedMode, setSelectedMode] = useState<SumoMode>(state.mode);

  const myState = state.players.find((p) => p.id === me.id);
  const alive = myState?.alive ?? false;
  const dashCd = myState?.dashCooldownLeft ?? 0;
  const dashReady = alive && dashCd <= 0.05;

  useEffect(() => {
    setSelectedMode(state.mode);
  }, [state.mode]);

  useEffect(() => {
    if (state.subphase !== 'active') return;
    const timer = window.setInterval(() => {
      onInput(vectorRef.current.dx, vectorRef.current.dy);
    }, 33);

    return () => {
      window.clearInterval(timer);
      onInput(0, 0);
    };
  }, [state.subphase, onInput]);

  const updateFromClientPoint = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);

    if (dist < 4) {
      vectorRef.current = { dx: 0, dy: 0 };
      setKnobPos({ x: 0, y: 0 });
      return;
    }

    const clampedDist = Math.min(dist, MAX_KNOB_OFFSET);
    const nx = rawX / dist;
    const ny = rawY / dist;
    const normMag = clampedDist / MAX_KNOB_OFFSET;

    vectorRef.current = { dx: nx * normMag, dy: ny * normMag };
    setKnobPos({ x: nx * clampedDist, y: ny * clampedDist });
    onInput(vectorRef.current.dx, vectorRef.current.dy);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!alive) return;
    e.preventDefault();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId || !alive) return;
    e.preventDefault();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const resetStick = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    vectorRef.current = { dx: 0, dy: 0 };
    setKnobPos({ x: 0, y: 0 });
    onInput(0, 0);
  };

  const triggerDash = () => {
    if (!dashReady) return;
    onDash();
    navigator.vibrate?.(45);
  };

  const statusPill =
    state.subphase === 'active'
      ? {
          cls: alive ? 'sumo-pill sumo-pill--emerald' : 'sumo-pill sumo-pill--red',
          text: alive ? 'BERTAHAN' : 'TERELIMINASI',
        }
      : { cls: 'sumo-pill sumo-pill--gold', text: 'SIAP' };

  const roundLabel = `SUMO 3D • R${state.round}/${state.totalRounds}`;

  const cdFraction = Math.max(0, Math.min(1, dashCd / 2.5));

  const modeCard = (
    mode: SumoMode,
    title: string,
    desc: string,
  ) => {
    const active = selectedMode === mode;
    return (
      <button
        type="button"
        className={
          active ? 'sumo-mode-card sumo-mode-card--selected' : 'sumo-mode-card'
        }
        onClick={() => {
          setSelectedMode(mode);
          onSelectMode(mode);
        }}
      >
        <div className="sumo-mode-title">{title}</div>
        <div className="sumo-mode-desc">{desc}</div>
      </button>
    );
  };

  let stage: ReactNode;
  if (state.subphase === 'title') {
    stage = me.isHost ? (
      <div className="sumo-title-stage">
        <div>
          <h1 className="sumo-title-heading">Pilih Mode Sumo 3D</h1>
          <p className="sumo-title-sub">Pilih format ronde, lalu mulai pertandingan</p>
        </div>
        <div className="sumo-mode-grid">
          {modeCard('classic', 'Klasik (3 Ronde)', 'Pertarungan penuh 3 ronde, poin menumpuk.')}
          {modeCard(
            'sudden-death',
            'Sudden Death (1 Ronde)',
            'Satu ronde cepat, langsung ke pemenang.',
          )}
        </div>
        <button
          type="button"
          className="sumo-cta sumo-cta--crimson"
          onClick={onStartRound}
        >
          <div className="sumo-cta-title">Mulai Ronde 1</div>
          <div className="sumo-cta-sub">Mulai pertandingan dengan mode terpilih</div>
        </button>
      </div>
    ) : (
      <div className="sumo-card sumo-wait-card">
        <div className="sumo-wait-text">Menunggu Host memulai Ronde 1...</div>
        <div className="sumo-wait-mode">
          Mode terpilih: {state.mode === 'sudden-death' ? 'Sudden Death' : 'Klasik'}
        </div>
      </div>
    );
  } else if (state.subphase === 'countdown') {
    stage = (
      <div className="sumo-countdown-stage">
        <div className="sumo-count-circle">
          {Math.max(1, Math.ceil(state.countdownLeft))}
        </div>
        <div className="sumo-count-round">
          RONDE {state.round} DARI {state.totalRounds}
        </div>
        <p className="sumo-count-hint">Siapkan jari di Joystick & tombol DASH!</p>
      </div>
    );
  } else {
    stage = (
      <div className="sumo-active-stage">
        {alive ? (
          <div
            className="sumo-joystick-zone"
            ref={baseRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={resetStick}
            onPointerCancel={resetStick}
          >
            <div className="sumo-joystick-base" />
            <div
              className="sumo-joystick-knob"
              style={{
                transform: `translate(calc(-50% + ${knobPos.x}px), calc(-50% + ${knobPos.y}px))`,
              }}
            />
          </div>
        ) : (
          <div className="sumo-card sumo-eliminated-card">
            <div className="sumo-eliminated-icon">💥</div>
            <h2 className="sumo-eliminated-title">Kamu Tereliminasi!</h2>
            <p className="sumo-eliminated-text">
              Tonton sisa pertandingan di layar utama.
            </p>
          </div>
        )}
        <p className="sumo-joystick-hint">
          {alive
            ? 'Geser Joystick 360° untuk menggerakkan karakter'
            : 'Menunggu ronde selesai...'}
        </p>
        <button
          type="button"
          className="sumo-dash-btn"
          disabled={!dashReady}
          onClick={triggerDash}
        >
          <span
            className="sumo-cooldown-fill"
            style={{ transform: `scaleX(${cdFraction})` }}
          />
          <span className="sumo-dash-inner">
            <div className="sumo-dash-title">DASH / TABRAK!</div>
            <div className="sumo-dash-sub">
              {dashReady
                ? 'SIAP DIGUNAKAN (Cooldown 2.5d)'
                : `COOLDOWN ${dashCd.toFixed(1)}d`}
            </div>
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="sumo-shell">
      <header className="sumo-topbar">
        {onBackToRemote ? (
          <button type="button" className="sumo-remote-btn" onClick={onBackToRemote}>
            Remote
          </button>
        ) : (
          <span />
        )}
        <span className="sumo-topbar-title">{roundLabel}</span>
        <span className={statusPill.cls}>{statusPill.text}</span>
      </header>

      {stage}

      <footer className="sumo-footer">
        {me.name}
        {me.isHost ? ' (Host)' : ''} • Skor: {me.score} pts • Room {roomCode}
      </footer>
    </div>
  );
}
