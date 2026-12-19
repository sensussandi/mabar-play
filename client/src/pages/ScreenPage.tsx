import { useEffect, useMemo, useState } from 'react';
import type { GameState, RoomState, RoundResult } from '../../../shared/types';
import { ScreenLobby } from '../components/ScreenLobby';
import { ScreenPodium } from '../components/ScreenPodium';
import { QuizScreen } from '../components/games/QuizScreen';
import { SumoScreen } from '../components/games/SumoScreen';
import { TapRaceScreen } from '../components/games/TapRaceScreen';
import { getSocket } from '../lib/socket';
import { isSfxMuted, playSfx, setSfxMuted } from '../lib/sound';

interface ScreenPageProps {
  onNavigate: (path: string) => void;
}

interface ServerInfo {
  lanUrl: string | null;
  lanIp?: string | null;
  port: number;
}

export function ScreenPage({ onNavigate }: ScreenPageProps) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [results, setResults] = useState<RoundResult | null>(null);
  const [serverInfo, setServerInfo] = useState<ServerInfo | null>(null);
  const [muted, setMuted] = useState<boolean>(() => isSfxMuted());

  useEffect(() => {
    fetch('/api/server-info')
      .then((r) => r.json())
      .then((data: ServerInfo) => setServerInfo(data))
      .catch(() => setServerInfo(null));
  }, []);

  useEffect(() => {
    const socket = getSocket();

    const createRoom = () => {
      socket.emit('screen:createRoom', (res) => {
        if (res?.ok) {
          setRoom(res.room);
          setGameState(null);
          setResults(res.room.lastResults);
        }
      });
    };

    const handleRoomUpdate = (nextRoom: RoomState) => {
      setRoom(nextRoom);
      if (nextRoom.phase === 'lobby') {
        setGameState(null);
        setResults(null);
      } else if (nextRoom.phase === 'playing') {
        setResults(null);
      } else if (nextRoom.phase === 'results' && nextRoom.lastResults) {
        setResults(nextRoom.lastResults);
      }
    };

    const handleGameState = (state: GameState) => {
      setGameState(state);
    };

    const handleResults = (roundResult: RoundResult) => {
      setResults(roundResult);
    };

    const handleSfx = (sfx: Parameters<typeof playSfx>[0]) => {
      playSfx(sfx);
    };

    socket.on('connect', createRoom);
    socket.on('room:update', handleRoomUpdate);
    socket.on('game:state', handleGameState);
    socket.on('game:results', handleResults);
    socket.on('game:sfx', handleSfx);

    if (socket.connected) {
      createRoom();
    }

    return () => {
      socket.off('connect', createRoom);
      socket.off('room:update', handleRoomUpdate);
      socket.off('game:state', handleGameState);
      socket.off('game:results', handleResults);
      socket.off('game:sfx', handleSfx);
    };
  }, []);

  const joinUrl = useMemo(() => {
    if (!room) return '';
    const hostname = window.location.hostname;
    const isLocalhost =
      hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';

    if (isLocalhost && serverInfo?.lanIp) {
      const activePort = window.location.port || String(serverInfo.port);
      return `http://${serverInfo.lanIp}:${activePort}/play?room=${room.code}`;
    }

    if (isLocalhost && serverInfo?.lanUrl) {
      return `${serverInfo.lanUrl}/play?room=${room.code}`;
    }

    return `${window.location.origin}/play?room=${room.code}`;
  }, [room, serverInfo]);

  const toggleMute = () => {
    const next = !muted;
    setSfxMuted(next);
    setMuted(next);
  };

  if (!room) {
    return (
      <div
        className="screen-shell"
        style={{ alignItems: 'center', justifyContent: 'center' }}
      >
        <div className="panel-card" style={{ textAlign: 'center', maxWidth: 420 }}>
          <h2 style={{ marginTop: 0 }}>Menyiapkan Layar Utama...</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
            Menghubungkan ke server MabarPlay untuk membuat kode room.
          </p>
        </div>
      </div>
    );
  }

  if (room.phase === 'playing' && gameState) {
    if (gameState.gameId === 'sumo') {
      return (
        <SumoScreen
          roomCode={room.code}
          state={gameState}
          muted={muted}
          onToggleMute={toggleMute}
        />
      );
    }
    if (gameState.gameId === 'quiz') {
      return (
        <QuizScreen
          roomCode={room.code}
          state={gameState}
          players={room.players}
          muted={muted}
          onToggleMute={toggleMute}
        />
      );
    }
    return (
      <TapRaceScreen
        roomCode={room.code}
        state={gameState}
        muted={muted}
        onToggleMute={toggleMute}
      />
    );
  }

  if (room.phase === 'results' && results) {
    return (
      <ScreenPodium
        room={room}
        results={results}
        muted={muted}
        onToggleMute={toggleMute}
      />
    );
  }

  return (
    <ScreenLobby
      room={room}
      joinUrl={joinUrl}
      muted={muted}
      onToggleMute={toggleMute}
      onNavigateHome={() => {
        getSocket().emit('room:leave');
        onNavigate('/');
      }}
    />
  );
}
