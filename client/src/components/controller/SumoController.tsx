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
  onChargeStart: () => void;
  onChargeRelease: () => void;
  onGuard: (active: boolean) => void;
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
  onDash: _onDash,
  onChargeStart,
  onChargeRelease,
  onGuard,
  onSelectMode,
  onStartRound,
  onBackToRemote,
}: SumoControllerProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const vectorRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const chargeHeldRef = useRef(false);
  const guardHeldRef = useRef(false);
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [selectedMode, setSelectedMode] = useState<SumoMode>(state.mode);

  const myState = state.players.find((p) => p.id === me.id);
  const alive = myState?.alive ?? false;
  const dashCooldownLeft = myState?.dashCooldownLeft ?? 0;
  const stamina = myState?.stamina ?? 100;
  const exhaustedLeft = myState?.exhaustedLeft ?? 0;
  const charging = myState?.charging ?? false;
  const chargeLevel = myState?.chargeLevel ?? 0;
  const guarding = myState?.guarding ?? false;
  const stunLeft = myState?.stunLeft ?? 0;
  const giantLeft = myState?.giantLeft ?? 0;
  const kos = myState?.kos ?? 0;
  const perfectCounterLeft = myState?.perfectCounterLeft ?? 0;
  const exhausted = exhaustedLeft > 0.05;
  const stunned = stunLeft > 0.05;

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

  useEffect(() => {
    return () => {
      if (chargeHeldRef.current) {
        chargeHeldRef.current = false;
        onChargeRelease();
      }
      if (guardHeldRef.current) {
        guardHeldRef.current = false;
        onGuard(false);
      }
    };
  }, [onChargeRelease, onGuard]);

  useEffect(() => {
    if (!alive || exhausted || stunned) {
      if (chargeHeldRef.current) {
        chargeHeldRef.current = false;
        onChargeRelease();
      }
      if (guardHeldRef.current) {
        guardHeldRef.current = false;
        onGuard(false);
      }
    }
  }, [alive, exhausted, stunned, onChargeRelease, onGuard]);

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

  const canStartCharge =
    alive && !exhausted && !stunned && dashCooldownLeft <= 0.05 && !guarding && !charging;

  const handleChargeDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (!canStartCharge) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    chargeHeldRef.current = true;
    onChargeStart();
    navigator.vibrate?.(20);
  };

  const handleChargeUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (!chargeHeldRef.current) return;
    e.preventDefault();
    chargeHeldRef.current = false;
    onChargeRelease();
    navigator.vibrate?.(45);
  };

  const canGuard = alive && !exhausted && !stunned;

  const handleGuardDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (!canGuard) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    guardHeldRef.current = true;
    onGuard(true);
    navigator.vibrate?.(15);
  };

  const handleGuardUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (!guardHeldRef.current) return;
    e.preventDefault();
    guardHeldRef.current = false;
    onGuard(false);
  };

  const statusPill =
    state.subphase === 'active'
      ? {
          cls: alive ? 'sumo-pill sumo-pill--emerald' : 'sumo-pill sumo-pill--red',
          text: alive ? 'BERTAHAN' : 'TERELIMINASI',
        }
      : { cls: 'sumo-pill sumo-pill--gold', text: 'SIAP' };

  const roundLabel = `SUMO 3D • R${state.round}/${state.totalRounds}`;

  const modeCard = (mode: SumoMode, title: string, desc: string) => {
    const activeMode = selectedMode === mode;
    return (
      <button
        type="button"
        className={
          activeMode ? 'sumo-mode-card sumo-mode-card--selected' : 'sumo-mode-card'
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
        <p className="sumo-count-hint">Siapkan jari di Joystick & tombol TABRAK!</p>
      </div>
    );
  } else {
    const staminaLabel = stunned
      ? 'STUNNED!'
      : exhausted
        ? `LELAH! (${exhaustedLeft.toFixed(1)}d)`
        : giantLeft > 0
          ? 'MODE RAKSASA!'
          : 'STAMINA';
    const staminaLabelClass = stunned
      ? 'sumo-stamina-label sumo-stamina-label--stun'
      : exhausted
        ? 'sumo-stamina-label sumo-stamina-label--exhausted'
        : giantLeft > 0
          ? 'sumo-stamina-label sumo-stamina-label--giant'
          : 'sumo-stamina-label';
    const staminaFillClass = exhausted
      ? 'sumo-stamina-fill sumo-stamina-fill--exhausted'
      : stamina < 35
        ? 'sumo-stamina-fill sumo-stamina-fill--low'
        : giantLeft > 0
          ? 'sumo-stamina-fill sumo-stamina-fill--giant'
          : 'sumo-stamina-fill';
    const staminaPct = Math.max(0, Math.min(100, stamina));

    const chargeDisabled = !alive || exhausted || stunned;
    const cooldownActive = dashCooldownLeft > 0.05 && !charging;
    const chargeFillPct = charging ? Math.round(chargeLevel * 100) : 0;
    const cooldownPct = Math.max(0, Math.min(100, (dashCooldownLeft / 2.5) * 100));
    const powerPct = Math.round(100 + chargeLevel * 120);

    const guardDisabled = !alive || exhausted || stunned;
    const guardActive = guarding;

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

        <div className="sumo-stamina-wrap">
          <div className="sumo-stamina-head">
            <span className={staminaLabelClass}>{staminaLabel}</span>
            <span className="sumo-stamina-value">{Math.round(staminaPct)}%</span>
          </div>
          <div className="sumo-stamina-track">
            <div className={staminaFillClass} style={{ width: `${staminaPct}%` }} />
          </div>
        </div>

        <p className="sumo-joystick-hint">
          {alive
            ? 'Geser Joystick 360° untuk menggerakkan karakter'
            : 'Menunggu ronde selesai...'}
        </p>

        <div className="sumo-action-row">
          <button
            type="button"
            className={
              'sumo-btn-charge' +
              (charging ? ' is-charging' : '') +
              (chargeDisabled ? ' is-disabled' : '') +
              (cooldownActive ? ' is-cooldown' : '')
            }
            disabled={chargeDisabled || (cooldownActive && !charging)}
            onPointerDown={handleChargeDown}
            onPointerUp={handleChargeUp}
            onPointerCancel={handleChargeUp}
            onPointerLeave={(e) => {
              if (chargeHeldRef.current) handleChargeUp(e);
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            {charging && <span className="sumo-charge-fill" style={{ width: `${chargeFillPct}%` }} />}
            {cooldownActive && !charging && (
              <span className="sumo-charge-cooldown-fill" style={{ width: `${cooldownPct}%` }} />
            )}
            <span className="sumo-action-inner">
              <span className="sumo-action-title">
                {stunned
                  ? 'STUN'
                  : exhausted
                    ? 'LELAH'
                    : charging
                      ? 'LEPAS UNTUK TABRAK!'
                      : cooldownActive
                        ? `COOLDOWN ${dashCooldownLeft.toFixed(1)}d`
                        : 'TABRAK'}
              </span>
              <span className="sumo-action-sub">
                {stunned
                  ? 'Tunggu pulih'
                  : exhausted
                    ? 'Stamina habis'
                    : charging
                      ? `DAYA ${powerPct}%`
                      : cooldownActive
                        ? 'Tunggu siap'
                        : 'Tahan untuk Charge'}
              </span>
            </span>
          </button>

          <button
            type="button"
            className={
              'sumo-btn-guard' +
              (guardActive ? ' is-guarding' : '') +
              (guardDisabled ? ' is-disabled' : '')
            }
            disabled={guardDisabled}
            onPointerDown={handleGuardDown}
            onPointerUp={handleGuardUp}
            onPointerCancel={handleGuardUp}
            onPointerLeave={(e) => {
              if (guardHeldRef.current) handleGuardUp(e);
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span className="sumo-action-inner">
              <span className="sumo-action-title">
                {stunned
                  ? 'STUN'
                  : exhausted
                    ? 'LELAH'
                    : guardActive
                      ? perfectCounterLeft > 0
                        ? 'COUNTER WINDOW!'
                        : 'PERISAI AKTIF'
                      : 'TAHAN'}
              </span>
              <span className="sumo-action-sub">
                {stunned
                  ? 'Tunggu pulih'
                  : exhausted
                    ? 'Stamina habis'
                    : guardActive
                      ? 'Lepas untuk berhenti'
                      : 'Guard / Counter'}
              </span>
            </span>
          </button>
        </div>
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
        {me.isHost ? ' (Host)' : ''} • Skor: {me.score} pts
        {kos > 0 ? ` • ${kos} KO` : ''} • Room {roomCode}
      </footer>
    </div>
  );
}
