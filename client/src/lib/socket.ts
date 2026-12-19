import { io, type Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from '../../../shared/types';

export type MabarSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let singleton: MabarSocket | null = null;

export function getSocket(): MabarSocket {
  if (!singleton) {
    singleton = io({
      autoConnect: true,
      reconnection: true,
    });
  }
  return singleton;
}
