import { useCallback, useEffect, useMemo, useState } from 'react';
import { GAME_CATALOG } from '../../../shared/constants';
import type {
  GameState,
  QuizCategory,
  QuizDurationOption,
  RemoteDirection,
  RoomState,
  RoundResult,
  SumoMode,
} from '../../../shared/types';
import { JoinForm } from '../components/controller/JoinForm';
import { LaunchController } from '../components/controller/LaunchController';
import { QuizController } from '../components/controller/QuizController';
import { RemoteController } from '../components/controller/RemoteController';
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
    (payload: { code: string; name: string; avatar: string; color: string }) => {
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

  const handleRemoteNavigate = useCallback(
    (dir: RemoteDirection) => {
      getSocket().emit('remote:navigate', { direction: dir });
    },
    [],
  );

  const handleRemoteConfirm = useCallback(() => {
    getSocket().emit('remote:confirm');
  }, []);

  const handleRemoteBack = useCallback(() => {
    getSocket().emit('remote:back');
  }, []);

  const handleLeaveRoom = useCallback(() => {
    getSocket().emit('room:leave');
    setRoom(null);
    setMyId(null);
    setGameState(null);
    setResults(null);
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

  const handleSumoDash = useCallback(() => {
    getSocket().emit('controller:sumoDash');
  }, []);

  const handleSumoSelectMode = useCallback((mode: SumoMode) => {
    getSocket().emit('sumo:selectMode', { mode });
  }, []);

  const handleSumoStartRound = useCallback(() => {
    getSocket().emit('sumo:startRound');
  }, []);

  const handleSumoChargeStart = useCallback(() => {
    getSocket().emit('controller:sumoChargeStart');
  }, []);

  const handleSumoChargeRelease = useCallback(() => {
    getSocket().emit('controller:sumoChargeRelease');
  }, []);

  const handleSumoGuard = useCallback((active: boolean) => {
    getSocket().emit('controller:sumoGuard', { active });
  }, []);

  const handleAddBot = useCallback(() => {
    getSocket().emit('room:addBot');
  }, []);

  const handleRemoveBot = useCallback(() => {
    getSocket().emit('room:removeBot');
  }, []);

  const handleQuizAnswer = useCallback((optionIndex: number) => {
    getSocket().emit('controller:quizAnswer', { optionIndex });
  }, []);

  const handleQuizSelectCategory = useCallback((category: QuizCategory) => {
    getSocket().emit('quiz:selectCategory', { category });
  }, []);

  const handleQuizSelectDuration = useCallback((duration: QuizDurationOption) => {
    getSocket().emit('quiz:selectDuration', { duration });
  }, []);

  const handleQuizStart = useCallback(() => {
    getSocket().emit('quiz:startQuiz');
  }, []);

  const handleTap = useCallback(() => {
    getSocket().emit('controller:tap');
  }, []);

  const handleBoost = useCallback(() => {
    getSocket().emit('controller:boost');
  }, []);

  const me = room && myId ? room.players.find((p) => p.id === myId) ?? null : null;
  const selectedGame = room
    ? GAME_CATALOG.find((g) => g.id === room.selectedGame)
    : undefined;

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

  if (room.phase === 'lobby') {
    if (room.lobbyStage === 'launch') {
      return (
        <LaunchController
          room={room}
          me={me}
          selectedGame={selectedGame ?? GAME_CATALOG[0]}
          onBackToRemote={handleRemoteBack}
          onStartGame={handleStartGame}
          onAddBot={handleAddBot}
          onRemoveBot={handleRemoveBot}
        />
      );
    }
    return (
      <RemoteController
        room={room}
        me={me}
        onNavigate={handleRemoteNavigate}
        onConfirm={handleRemoteConfirm}
        onLeave={handleLeaveRoom}
        onAddBot={handleAddBot}
        onRemoveBot={handleRemoveBot}
      />
    );
  }

  if (room.phase === 'playing' && gameState) {
    const onBack = me.isHost ? handleReturnToLobby : undefined;
    if (gameState.gameId === 'sumo') {
      return (
        <SumoController
          roomCode={room.code}
          me={me}
          state={gameState}
          onInput={handleSumoInput}
          onDash={handleSumoDash}
          onChargeStart={handleSumoChargeStart}
          onChargeRelease={handleSumoChargeRelease}
          onGuard={handleSumoGuard}
          onSelectMode={handleSumoSelectMode}
          onStartRound={handleSumoStartRound}
          onBackToRemote={onBack}
        />
      );
    }
    if (gameState.gameId === 'quiz') {
      return (
        <QuizController
          roomCode={room.code}
          me={me}
          state={gameState}
          onAnswer={handleQuizAnswer}
          onSelectCategory={handleQuizSelectCategory}
          onSelectDuration={handleQuizSelectDuration}
          onStartQuiz={handleQuizStart}
          onBackToRemote={onBack}
        />
      );
    }
    return (
      <TapRaceController
        me={me}
        state={gameState}
        onTap={handleTap}
        onBoost={handleBoost}
        onBackToRemote={onBack}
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
        onBackToRemote={me.isHost ? handleReturnToLobby : undefined}
      />
    );
  }

  return null;
}



