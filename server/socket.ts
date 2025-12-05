import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";

interface Room {
  code: string;
  players: string[];
  p1Character?: number;
  p2Character?: number;
  gameState?: GameState;
  createdAt: number;
}

interface GameState {
  p1Health: number;
  p2Health: number;
  p1Position: { x: number; y: number };
  p2Position: { x: number; y: number };
  p1Wins: number;
  p2Wins: number;
  currentRound: number;
  roundActive: boolean;
  roundTimer: number;
}

interface PlayerInput {
  type: 'move' | 'attack' | 'block' | 'jump' | 'crouch';
  data: any;
}

const rooms: Map<string, Room> = new Map();
const playerRooms: Map<string, string> = new Map();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function setupSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    },
    path: "/socket.io"
  });

  io.on("connection", (socket: Socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    socket.on("create_room", (callback) => {
      let code = generateRoomCode();
      while (rooms.has(code)) {
        code = generateRoomCode();
      }

      const room: Room = {
        code,
        players: [socket.id],
        createdAt: Date.now(),
      };

      rooms.set(code, room);
      playerRooms.set(socket.id, code);
      socket.join(code);

      console.log(`[Socket] Room created: ${code} by ${socket.id}`);
      callback({ success: true, code, playerNum: 1 });
    });

    socket.on("join_room", (code: string, callback) => {
      const room = rooms.get(code.toUpperCase());

      if (!room) {
        callback({ success: false, error: "Room not found" });
        return;
      }

      if (room.players.length >= 2) {
        callback({ success: false, error: "Room is full" });
        return;
      }

      room.players.push(socket.id);
      playerRooms.set(socket.id, code.toUpperCase());
      socket.join(code.toUpperCase());

      console.log(`[Socket] Player joined room: ${code} - ${socket.id}`);
      callback({ success: true, code: code.toUpperCase(), playerNum: 2 });

      io.to(code.toUpperCase()).emit("player_joined", {
        playerCount: room.players.length,
      });
    });

    socket.on("select_character", (characterIndex: number) => {
      const roomCode = playerRooms.get(socket.id);
      if (!roomCode) return;

      const room = rooms.get(roomCode);
      if (!room) return;

      const playerNum = room.players.indexOf(socket.id) + 1;
      
      if (playerNum === 1) {
        room.p1Character = characterIndex;
      } else {
        room.p2Character = characterIndex;
      }

      socket.to(roomCode).emit("opponent_character", {
        playerNum,
        characterIndex,
      });

      console.log(`[Socket] Character selected: P${playerNum} -> ${characterIndex}`);
    });

    socket.on("start_game", (data: { p1Character: number; p2Character: number }) => {
      const roomCode = playerRooms.get(socket.id);
      if (!roomCode) return;

      const room = rooms.get(roomCode);
      if (!room || room.players.length < 2) return;

      room.p1Character = data.p1Character;
      room.p2Character = data.p2Character;
      room.gameState = {
        p1Health: 100,
        p2Health: 100,
        p1Position: { x: 300, y: 520 },
        p2Position: { x: 980, y: 520 },
        p1Wins: 0,
        p2Wins: 0,
        currentRound: 1,
        roundActive: false,
        roundTimer: 90,
      };

      io.to(roomCode).emit("game_start", {
        p1Character: room.p1Character,
        p2Character: room.p2Character,
      });

      console.log(`[Socket] Game started in room: ${roomCode}`);
    });

    socket.on("player_input", (input: PlayerInput) => {
      const roomCode = playerRooms.get(socket.id);
      if (!roomCode) return;

      const room = rooms.get(roomCode);
      if (!room) return;

      const playerNum = room.players.indexOf(socket.id) + 1;

      socket.to(roomCode).emit("opponent_input", {
        playerNum,
        input,
      });
    });

    socket.on("player_state", (state: { x: number; y: number; health: number; blocking: boolean }) => {
      const roomCode = playerRooms.get(socket.id);
      if (!roomCode) return;

      const room = rooms.get(roomCode);
      if (!room) return;

      const playerNum = room.players.indexOf(socket.id) + 1;

      socket.to(roomCode).emit("opponent_state", {
        playerNum,
        state,
      });
    });

    socket.on("attack_hit", (data: { damage: number; attackType: string }) => {
      const roomCode = playerRooms.get(socket.id);
      if (!roomCode) return;

      const room = rooms.get(roomCode);
      if (!room) return;

      const playerNum = room.players.indexOf(socket.id) + 1;

      socket.to(roomCode).emit("receive_hit", {
        attackerNum: playerNum,
        damage: data.damage,
        attackType: data.attackType,
      });
    });

    socket.on("round_end", (data: { winner: number; p1Health: number; p2Health: number }) => {
      const roomCode = playerRooms.get(socket.id);
      if (!roomCode) return;

      io.to(roomCode).emit("round_result", data);
    });

    socket.on("leave_room", () => {
      handleDisconnect(socket);
    });

    socket.on("disconnect", () => {
      handleDisconnect(socket);
    });

    function handleDisconnect(socket: Socket) {
      const roomCode = playerRooms.get(socket.id);
      if (roomCode) {
        const room = rooms.get(roomCode);
        if (room) {
          room.players = room.players.filter(id => id !== socket.id);
          
          if (room.players.length === 0) {
            rooms.delete(roomCode);
            console.log(`[Socket] Room deleted: ${roomCode}`);
          } else {
            io.to(roomCode).emit("player_left");
            console.log(`[Socket] Player left room: ${roomCode}`);
          }
        }
        playerRooms.delete(socket.id);
      }
      console.log(`[Socket] Client disconnected: ${socket.id}`);
    }
  });

  setInterval(() => {
    const now = Date.now();
    const timeout = 30 * 60 * 1000;
    
    rooms.forEach((room, code) => {
      if (room.players.length === 0 && now - room.createdAt > timeout) {
        rooms.delete(code);
        console.log(`[Socket] Expired room cleaned up: ${code}`);
      }
    });
  }, 60000);

  console.log("[Socket] Socket.io server initialized");
  return io;
}
