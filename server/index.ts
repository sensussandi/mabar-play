import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { Server } from 'socket.io';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from '../shared/types';
import { RoomManager } from './roomManager';
import { registerSocketHandlers } from './socketHandler';

function detectLanIp(): string | null {
  const interfaces = os.networkInterfaces();
  const candidates: string[] = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    const lowerName = name.toLowerCase();
    // Skip obvious virtual/VPN adapters when better Wi-Fi/Ethernet exists
    const isLikelyVirtual =
      lowerName.includes('virtual') ||
      lowerName.includes('vmware') ||
      lowerName.includes('vbox') ||
      lowerName.includes('wsl') ||
      lowerName.includes('docker') ||
      lowerName.includes('hyper-v');

    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal) {
        if (!isLikelyVirtual) {
          return addr.address;
        }
        candidates.push(addr.address);
      }
    }
  }

  return candidates[0] ?? null;
}

export function createAppServer() {
  const app = express();
  app.use(express.json());

  const httpServer = http.createServer(app);
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: '*',
    },
  });

  const roomManager = new RoomManager();
  const { stopAllLoops } = registerSocketHandlers(io, roomManager);

  app.get('/api/server-info', (_req, res) => {
    const addr = httpServer.address();
    const port =
      addr && typeof addr === 'object'
        ? (addr as AddressInfo).port
        : Number(process.env.PORT || 3001);
    const lanIp = detectLanIp();
    const lanUrl = lanIp ? `http://${lanIp}:${port}` : null;
    res.json({ lanUrl, lanIp, port });
  });

  const clientDistCandidates = [
    path.resolve(process.cwd(), 'dist', 'client'),
    path.resolve(__dirname, '..', '..', 'client'),
  ];
  const clientDistDir = clientDistCandidates.find((dir) =>
    fs.existsSync(path.join(dir, 'index.html')),
  );

  if (clientDistDir) {
    app.use(express.static(clientDistDir));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
        return next();
      }
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  return { app, httpServer, io, roomManager, stopAllLoops };
}

function isDirectExecution(): boolean {
  if (process.env.VITEST) return false;
  if (typeof require !== 'undefined' && require.main === module) return true;
  const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
  return (
    entry.endsWith(path.join('server', 'index.ts')) ||
    entry.endsWith(path.join('server', 'index.js'))
  );
}

if (isDirectExecution()) {
  const port = Number(process.env.PORT || 3001);
  const { httpServer } = createAppServer();
  httpServer.listen(port, '0.0.0.0', () => {
    const lanIp = detectLanIp();
    console.log(`MabarPlay server aktif di http://localhost:${port}`);
    if (lanIp) {
      console.log(`Akses LAN (Wi-Fi): http://${lanIp}:${port}`);
    }
  });
}
