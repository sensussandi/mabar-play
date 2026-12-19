import { useState, type FormEvent } from 'react';
import {
  AVATARS,
  MAX_NAME_LENGTH,
  ROOM_CODE_LENGTH,
} from '../../../../shared/constants';

interface JoinFormProps {
  initialRoomCode: string;
  error: string | null;
  joining: boolean;
  onJoin: (payload: { code: string; name: string; avatar: string }) => void;
  onNavigateHome: () => void;
}

export function JoinForm({
  initialRoomCode,
  error,
  joining,
  onJoin,
  onNavigateHome,
}: JoinFormProps) {
  const [code, setCode] = useState(initialRoomCode);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string>(AVATARS[0]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onJoin({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      avatar,
    });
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

      <form className="join-card" onSubmit={handleSubmit}>
        <div>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 900 }}>
            Gabung ke Room
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Masukkan kode 4 huruf dari layar utama dan pilih avatarmu!
          </p>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <div>
          <label className="form-label" htmlFor="room-code-input">
            Kode Room
          </label>
          <input
            id="room-code-input"
            type="text"
            className="code-input"
            style={{ width: '100%' }}
            placeholder="KR7X"
            maxLength={ROOM_CODE_LENGTH}
            value={code}
            onChange={(e) =>
              setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
            }
            autoComplete="off"
            required
          />
        </div>

        <div>
          <label className="form-label" htmlFor="nickname-input">
            Nama Pemain (maks. {MAX_NAME_LENGTH} karakter)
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
          className="btn btn-magenta"
          style={{ width: '100%', padding: '15px', fontSize: '1.05rem' }}
          disabled={joining}
        >
          {joining ? 'Menghubungkan...' : 'Gabung Room →'}
        </button>
      </form>
    </div>
  );
}
