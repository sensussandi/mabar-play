import { useEffect, useMemo, useState } from 'react';
import type { GameId, GameState, LobbyStage, RoomState, RoundResult } from '../../../shared/types';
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
    const params = new URLSearchParams(window.location.search);
    const gameParam = params.get('game') as GameId | null;

    const createRoom = () => {
      socket.emit('screen:createRoom', (res) => {
        if (res?.ok) {
          setRoom(res.room);
          if (gameParam && res.room.selectedGame !== gameParam) {
            socket.emit('screen:selectGame', { gameId: gameParam });
          }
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
    socket.on('connect', createRoom);
    socket.on('room:update', handleRoomUpdate);
    socket.on('game:state', (s) => setGameState(s));
    socket.on('game:results', (r) => setResults(r));
    socket.on('game:sfx', (s) => playSfx(s));

    if (socket.connected) createRoom();

    return () => {
      socket.off('connect', createRoom);
      socket.off('room:update', handleRoomUpdate);
    };
  }, []);

  const joinUrl = useMemo(() => {
    if (!room) return '';
    const hostname = window.location.hostname;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    if (isLocal && serverInfo?.lanIp) {
      const port = window.location.port || String(serverInfo.port);
      return `http://${serverInfo.lanIp}:${port}/play?room=${room.code}`;
    }
    return `${window.location.origin}/play?room=${room.code}`;
  }, [room, serverInfo]);

  if (!room) return <div className="screen-shell">Menyiapkan...</div>;

  if (room.phase === 'playing' && gameState) {
    if (gameState.gameId === 'sumo') {
      return (
        <SumoScreen
          room={room}
          state={gameState}
          muted={muted}
          onToggleMute={() => setMuted((s) => { setSfxMuted(!s); return !s; })}
          onSelectMode={(mode) => getSocket().emit('sumo:selectMode', { mode })}
          onStartRound={() => getSocket().emit('sumo:startRound')}
          onReturnToLobby={() => { getSocket().emit('room:leave'); onNavigate('/catalog'); }}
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
          onToggleMute={() => setMuted((s) => { setSfxMuted(!s); return !s; })}
          onSelectCategory={(category) => getSocket().emit('quiz:selectCategory', { category })}
          onSelectDuration={(duration) => getSocket().emit('quiz:selectDuration', { duration })}
          onStartQuiz={() => getSocket().emit('quiz:startQuiz')}
          onReturnToLibrary={() => { getSocket().emit('room:leave'); onNavigate('/catalog'); }}
        />
      );
    }
    return <TapRaceScreen roomCode={room.code} state={gameState} muted={muted} onToggleMute={() => setMuted(s => { setSfxMuted(!s); return !s; })} />;
  }

  if (room.phase === 'results' && results) return <ScreenPodium room={room} results={results} muted={muted} onToggleMute={() => setMuted(s => { setSfxMuted(!s); return !s; })} />;

  return (
    <ScreenLobby
      room={room}
      joinUrl={joinUrl}
      muted={muted}
      onToggleMute={() => setMuted(s => { setSfxMuted(!s); return !s; })}
      onNavigateHome={() => { getSocket().emit('room:leave'); onNavigate('/'); }}
      onSelectGame={(gameId: GameId) => getSocket().emit('screen:selectGame', { gameId })}
      onSetLobbyStage={(stage: LobbyStage) => getSocket().emit('screen:setLobbyStage', { stage })}
      onStartGame={() => getSocket().emit('screen:startGame')}
      onAddBot={() => getSocket().emit('room:addBot')}
      onRemoveBot={(playerId?: string) => getSocket().emit('room:removeBot', playerId ? { playerId } : undefined)}
    />
  );
}