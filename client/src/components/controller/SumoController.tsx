import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Player, SumoState } from '../../../../shared/types';

interface SumoControllerProps {
  me: Player;
  state: SumoState;
  onInput: (dx: number, dy: number) => void;
  onBackToRemote?: () => void;
}

const MAX_KNOB_OFFSET = 76;

export function SumoController({ me, state, onInput, onBackToRemote }: SumoControllerProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const vectorRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const mySumo = state.players.find((p) => p.id === me.id);
  const alive = mySumo?.alive ?? false;

  // Stream joystick vector at ~30 Hz while mounted and reset to 0 on unmount
  useEffect(() => {
    const timer = window.setInterval(() => {
      onInput(vectorRef.current.dx, vectorRef.current.dy);
    }, 33);

    return () => {
      window.clearInterval(timer);
      onInput(0, 0);
    };
  }, [onInput]);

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

  return (
    <div className="play-shell">
      <header className="play-topbar">
        {onBackToRemote && (
          <button type="button" className="btn btn-indigo" onClick={onBackToRemote}>
            ← Remote
          </button>
        )}
        <span style={{ fontWeight: 900, color: 'var(--cyan)', letterSpacing: '0.04em', flex: 1, textAlign: 'center' }}>
          SUMO ARENA
        </span>
        <span className={`pill ${alive ? 'pill-emerald' : 'pill-danger'}`}>
          {alive ? '● BERTAHAN' : '✕ TERELIMINASI'}
        </span>
      </header>

      <div className="joystick-stage">
        {alive ? (
          <div
            ref={baseRef}
            className="joystick-base"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={resetStick}
            onPointerCancel={resetStick}
          >
            <div
              className="joystick-knob"
              style={{
                transform: `translate(calc(-50% + ${knobPos.x}px), calc(-50% + ${knobPos.y}px))`,
              }}
            />
          </div>
        ) : (
          <div className="panel-card" style={{ textAlign: 'center', width: '100%', padding: 28 }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>💥</div>
            <h2 style={{ margin: '0 0 6px' }}>Kamu Tereliminasi!</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Saksikan sisa pertarungan di layar utama...
            </p>
          </div>
        )}

        <p
          style={{
            margin: 0,
            textAlign: 'center',
            fontSize: '0.86rem',
            color: 'var(--text-secondary)',
            maxWidth: 260,
          }}
        >
          {alive
            ? 'Geser joystick ke segala arah untuk mendorong lawan keluar ring!'
            : 'Ronde akan segera berakhir saat tersisa 1 pemenang.'}
        </p>
      </div>

      <footer
        style={{
          textAlign: 'center',
          fontSize: '0.82rem',
          fontWeight: 700,
          color: 'var(--text-secondary)',
        }}
      >
        {me.avatar} {me.name} • Total Skor: {me.score} pts
      </footer>
    </div>
  );
}
