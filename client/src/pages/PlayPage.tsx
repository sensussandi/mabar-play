import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  GameId,
  GameState,
  RoomState,
  RoundResult,
} from '../../../shared/types';
import { JoinForm } from '../components/controller/JoinForm';
import { LobbyController } from '../components/controller/LobbyController';
import { QuizController } from '../components/controller/QuizController';
import { ResultsController } from '../components/controller/ResultsController';
import { SumoController } from '../components/controller/SumoController';
import { TapRaceController } from '../components/controller/TapRaceController';
import { getSocket } from '../lib/socket';

interface PlayPageProps {
  onNavigate: (path: string) => void;
}

function getInitialRoomParam(): string {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('room') ?? '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}

export function PlayPage({ onNavigate }: PlayPageProps) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [results, setResults] = useState<RoundResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const initialCode = useMemo(() => getInitialRoomParam(), []);

  useEffect(() => {
    const socket = getSocket();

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

    const handleRoomClosed = (payload: { reason: string }) => {
      setRoom(null);
      setMyId(null);
      setGameState(null);
      setResults(null);
      setError(payload.reason || 'Room telah ditutup oleh layar utama.');
    };

    const handleDisconnect = () => {
      setRoom((currentRoom) => {
        if (currentRoom) {
          setError('Koneksi ke server terputus. Silakan gabung kembali ke room.');
        }
        return null;
      });
      setMyId(null);
      setGameState(null);
      setResults(null);
      setJoining(false);
    };

    socket.on('room:update', handleRoomUpdate);
    socket.on('game:state', handleGameState);
    socket.on('game:results', handleResults);
    socket.on('room:closed', handleRoomClosed);
    socket.on('disconnect', handleDisconnect);

    return () => {
      socket.off('room:update', handleRoomUpdate);
      socket.off('game:state', handleGameState);
      socket.off('game:results', handleResults);
      socket.off('room:closed', handleRoomClosed);
      socket.off('disconnect', handleDisconnect);
    };
  }, []);

  const handleJoin = useCallback(
    (payload: { code: string; name: string; avatar: string }) => {
      const socket = getSocket();
      setError(null);
      setJoining(true);

      socket.emit('player:joinRoom', payload, (res) => {
        setJoining(false);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setRoom(res.room);
        setMyId(res.player.id);
        setGameState(null);
        setResults(res.room.lastResults);
      });
    },
    [],
  );

  const handleSelectGame = useCallback((gameId: GameId) => {
    getSocket().emit('host:selectGame', { gameId });
  }, []);

  const handleStartGame = useCallback(() => {
    getSocket().emit('host:startGame');
  }, []);

  const handlePlayAgain = useCallback(() => {
    getSocket().emit('host:playAgain');
  }, []);

  const handleReturnToLobby = useCallback(() => {
    getSocket().emit('host:returnToLobby');
  }, []);

  const handleSumoInput = useCallback((dx: number, dy: number) => {
    getSocket().emit('controller:sumoInput', { dx, dy });
  }, []);

  const handleQuizAnswer = useCallback((optionIndex: number) => {
    getSocket().emit('controller:quizAnswer', { optionIndex });
  }, []);

  const handleTap = useCallback(() => {
    getSocket().emit('controller:tap');
  }, []);

  const handleBoost = useCallback(() => {
    getSocket().emit('controller:boost');
  }, []);

  const me = room && myId ? room.players.find((p) => p.id === myId) ?? null : null;

  if (!room || !me) {
    return (
      <JoinForm
        initialRoomCode={initialCode}
        error={error}
        joining={joining}
        onJoin={handleJoin}
        onNavigateHome={() => onNavigate('/')}
      />
    );
  }

  if (room.phase === 'playing' && gameState) {
    if (gameState.gameId === 'sumo') {
      return (
        <SumoController me={me} state={gameState} onInput={handleSumoInput} />
      );
    }
    if (gameState.gameId === 'quiz') {
      return (
        <QuizController me={me} state={gameState} onAnswer={handleQuizAnswer} />
      );
    }
    return (
      <TapRaceController
        me={me}
        state={gameState}
        onTap={handleTap}
        onBoost={handleBoost}
      />
    );
  }

  if (room.phase === 'results') {
    return (
      <ResultsController
        room={room}
        me={me}
        results={results ?? room.lastResults}
        onPlayAgain={handlePlayAgain}
        onReturnToLobby={handleReturnToLobby}
      />
    );
  }

  return (
    <LobbyController
      room={room}
      me={me}
      onSelectGame={handleSelectGame}
      onStartGame={handleStartGame}
    />
  );
}
