import {
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ClipboardEvent,
  useRef,
  useEffect,
} from 'react';
import {
  AVATARS,
  MAX_NAME_LENGTH,
  ROOM_CODE_LENGTH,
  PROFILE_COLORS,
} from '../../../../shared/constants';

interface JoinFormProps {
  initialRoomCode: string;
  error: string | null;
  joining: boolean;
  onJoin: (payload: { code: string; name: string; avatar: string; color: string }) => void;
  onNavigateHome: () => void;
}

export function JoinForm({
  initialRoomCode,
  error,
  joining,
  onJoin,
  onNavigateHome,
}: JoinFormProps) {
  const [code, setCode] = useState(initialRoomCode.padEnd(ROOM_CODE_LENGTH, ' '));
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string>(AVATARS[0]);
  const [color, setColor] = useState<string>(PROFILE_COLORS[0]);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (initialRoomCode.length > 0) {
      setCode(initialRoomCode.padEnd(ROOM_CODE_LENGTH, ' '));
    }
  }, [initialRoomCode]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onJoin({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      avatar,
      color,
    });
  };

  const handleCodeChange = (idx: number, val: string) => {
    const char = val.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const newCode = code.split('');
    newCode[idx] = char || ' ';
    const nextCode = newCode.join('');
    setCode(nextCode);

    if (char && idx < ROOM_CODE_LENGTH - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[idx].trim() && idx > 0) {
      e.preventDefault();
      inputsRef.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = e.clipboardData
      .getData('text')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, ROOM_CODE_LENGTH);
    if (!text) return;
    setCode(text.padEnd(ROOM_CODE_LENGTH, ' '));
    const target = Math.min(text.length, ROOM_CODE_LENGTH - 1);
    inputsRef.current[target]?.focus();
  };

  return (
    <div className="play-shell">
      <header className="play-topbar">
        <button
          type="button"
          className="brand-row"
          onClick={onNavigateHome}
          style={{ fontSize: '1.05rem' }}
        >
          <span className="brand-badge" style={{ width: 28, height: 28, fontSize: '0.95rem' }}>
            M
          </span>
          <span>MabarPlay</span>
        </button>
        <span className="pill pill-magenta">CONTROLLER HP</span>
      </header>

      <main>
        <form className="join-card" onSubmit={handleSubmit}>
        <div>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 900 }}>
            Gabung Room
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Masukkan kode 4 huruf dari layar utama atau scan QR untuk masuk sebagai remote HP.
          </p>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <div>
          <label className="form-label" htmlFor="code-0">
            Kode Room
          </label>
          <div className="code-box-row">
            {Array.from({ length: ROOM_CODE_LENGTH }).map((_, i) => (
              <input
                key={i}
                id={`code-${i}`}
                ref={(el) => {
                  inputsRef.current[i] = el;
                }}
                type="text"
                className="code-box-cell"
                maxLength={1}
                aria-label={`Digit kode room ${i + 1}`}
                value={code[i].trim()}
                onChange={(e) => handleCodeChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={handlePaste}
                required
              />
            ))}
          </div>
        </div>

        <div>
          <label className="form-label" htmlFor="nickname-input">
            Nama Pemain
          </label>
          <input
            id="nickname-input"
            type="text"
            className="text-input"
            placeholder="Contoh: Raka"
            maxLength={MAX_NAME_LENGTH}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            required
          />
        </div>

        <div>
          <span className="form-label">Warna Profil</span>
          <div className="color-swatch-row">
            {PROFILE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-swatch ${color === c ? 'active' : ''}`}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={`Pilih warna ${c}`}
              />
            ))}
          </div>
        </div>

        <div>
          <span className="form-label">Pilih Avatar</span>
          <div className="avatar-picker-grid">
            {AVATARS.map((item) => (
              <button
                key={item}
                type="button"
                className={`avatar-option ${avatar === item ? 'selected' : ''}`}
                onClick={() => setAvatar(item)}
                aria-label={`Pilih avatar ${item}`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-sky"
          style={{ width: '100%', padding: '15px', fontSize: '1.05rem' }}
          disabled={joining}
        >
          {joining ? 'Menghubungkan...' : 'Masuk & Buka Remote →'}
        </button>
      </form>
      </main>
    </div>
  );
}
