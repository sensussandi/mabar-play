export type GameId = 'sumo' | 'quiz' | 'tap-race';

export type RoomPhase = 'lobby' | 'playing' | 'results';

export type LobbyStage = 'station' | 'crew' | 'launch';

export type RemoteDirection = 'up' | 'down' | 'left' | 'right';

export type SumoMode = 'classic' | 'sudden-death';

export type SumoSubphase = 'title' | 'countdown' | 'active';

export type SfxType =
  | 'join'
  | 'start'
  | 'bump'
  | 'fall'
  | 'tap'
  | 'boost'
  | 'counter'
  | 'clash'
  | 'shiko'
  | 'powerup'
  | 'correct'
  | 'wrong'
  | 'win'
  | 'reveal';

export interface GameCatalogItem {
  id: GameId;
  title: string;
  tagline: string;
  description: string;
  controlsHint: string;
  icon: string;
  accentColor: string;
  category?: string;
  minPlayers: number;
  maxPlayers: number;
}

export interface UpcomingGameItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  playersLabel: string;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  isHost: boolean;
  joinedAt: number;
  isBot?: boolean;
}

export interface RoundStanding {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  rank: number;
  pointsEarned: number;
  totalScore?: number;
  detail?: string;
  kos?: number;
}

export interface RoundResult {
  gameId: GameId;
  standings: RoundStanding[];
  deltas: Record<string, number>;
  round?: number;
  totalRounds?: number;
  mode?: SumoMode;
}

export interface RoomState {
  code: string;
  screenSocketId: string;
  phase: RoomPhase;
  selectedGame: GameId;
  players: Player[];
  lastResults: RoundResult | null;
  lobbyStage: LobbyStage;
}

// --- Sumo Arena ---
export type SumoPowerUpType = 'giant' | 'shiko';

export interface SumoPowerUp {
  id: string;
  type: SumoPowerUpType;
  x: number;
  y: number;
  spawnedAt: number;
}

export interface SumoEffectEvent {
  id: string;
  type: 'clash' | 'counter' | 'shiko' | 'ko';
  x: number;
  y: number;
  text?: string;
}

export interface SumoPlayerState {
  id: string;
  name: string;
  avatar: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  alive: boolean;
  eliminatedAt: number | null;
  dashCooldownLeft: number;
  dashActiveLeft: number;
  facingAngle: number;
  lastHitBy: string | null;
  stamina: number;
  exhaustedLeft: number;
  charging: boolean;
  chargeLevel: number;
  dashPower: number;
  guarding: boolean;
  perfectCounterLeft: number;
  stunLeft: number;
  giantLeft: number;
  kos: number;
}

export interface SumoEliminationEntry {
  playerId: string;
  name: string;
  avatar: string;
  time: number;
  pushedByName?: string | null;
  koBonus?: number;
}

export interface SumoState {
  gameId: 'sumo';
  arenaRadius: number;
  initialRadius: number;
  minRadius: number;
  playerRadius: number;
  elapsed: number;
  players: SumoPlayerState[];
  eliminationLog: SumoEliminationEntry[];
  powerUps: SumoPowerUp[];
  hitstopMs: number;
  screenShake: number;
  effects: SumoEffectEvent[];
  subphase: SumoSubphase;
  mode: SumoMode;
  round: number;
  totalRounds: number;
  countdownLeft: number;
  shrinkStartsIn: number;
}

// --- Kuis Kilat ---
export type QuizCategory = 'math' | 'general' | 'flags' | 'mixed';
export type QuizDurationOption = 5 | 10 | 15;

export type QuizSubphase = 'setup' | 'question' | 'reveal';

export interface QuizQuestion {
  id: string;
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  flagCode?: string;
  topicKey?: 'math' | 'general' | 'flags';
}

export interface QuizAnswerAward {
  optionIndex: number;
  correct: boolean;
  points: number;
  answerTimeSeconds?: number;
}

export interface QuizState {
  gameId: 'quiz';
  subphase: QuizSubphase;
  round: number;
  totalRounds: number;
  category: string;
  question: string;
  options: [string, string, string, string];
  timeLeft: number;
  duration: number;
  correctIndex: number | null;
  answeredPlayerIds: string[];
  lastRoundAwards: Record<string, QuizAnswerAward>;
  scores: Record<string, number>;
  selectedCategory: QuizCategory;
  questionDuration: QuizDurationOption;
  flagCode?: string | null;
}

// --- Adu Cepat ---
export interface TapRacePlayerState {
  id: string;
  name: string;
  avatar: string;
  color: string;
  progress: number;
  taps: number;
  boostCooldownLeft: number;
  boostActiveLeft: number;
  finishRank: number | null;
  finishTime: number | null;
  active: boolean;
}

export interface TapRaceState {
  gameId: 'tap-race';
  timeLeft: number;
  maxDuration: number;
  elapsed: number;
  players: TapRacePlayerState[];
  firstFinishElapsed: number | null;
}

export type GameState = SumoState | QuizState | TapRaceState;

// --- Socket.IO Protocol ---
export interface CreateRoomAck {
  ok: true;
  room: RoomState;
}

export type JoinRoomAck =
  | { ok: true; room: RoomState; player: Player }
  | { ok: false; error: string };

export interface ClientToServerEvents {
  'screen:createRoom': (callback?: (res: CreateRoomAck) => void) => void;
  'player:joinRoom': (
    payload: { code: string; name: string; avatar?: string; color?: string },
    callback?: (res: JoinRoomAck) => void,
  ) => void;
  'room:leave': () => void;
  'host:selectGame': (payload: { gameId: GameId }) => void;
  'host:startGame': () => void;
  'host:playAgain': () => void;
  'host:returnToLobby': () => void;
  'controller:sumoInput': (payload: { dx: number; dy: number }) => void;
  'controller:sumoDash': () => void;
  'controller:sumoChargeStart': () => void;
  'controller:sumoChargeRelease': () => void;
  'controller:sumoGuard': (payload: { active: boolean }) => void;
  'sumo:selectMode': (payload: { mode: SumoMode }) => void;
  'sumo:startRound': () => void;
  'quiz:selectCategory': (payload: { category: QuizCategory }) => void;
  'quiz:selectDuration': (payload: { duration: QuizDurationOption }) => void;
  'quiz:startQuiz': () => void;
  'controller:quizAnswer': (payload: { optionIndex: number }) => void;
  'controller:tap': () => void;
  'controller:boost': () => void;
  'room:addBot': () => void;
  'room:removeBot': (payload?: { playerId?: string }) => void;
  'remote:navigate': (payload: { direction: RemoteDirection }) => void;
  'remote:confirm': () => void;
  'remote:back': () => void;
  'screen:selectGame': (payload: { gameId: GameId }) => void;
  'screen:setLobbyStage': (payload: { stage: LobbyStage }) => void;
  'screen:startGame': () => void;
}

export interface ServerToClientEvents {
  'room:update': (room: RoomState) => void;
  'game:state': (state: GameState) => void;
  'game:sfx': (sfx: SfxType) => void;
  'game:results': (results: RoundResult) => void;
  'room:closed': (payload: { reason: string }) => void;
}
