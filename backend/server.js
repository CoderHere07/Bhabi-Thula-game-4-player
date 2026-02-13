const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const ip = require("ip");
const {
  gameState,
  initGame,
  handlePlay,
  getPublicState,
  updatePlayerProfile,
} = require("./gameManager");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const players = {}; // socketId -> playerIndex

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Assign Player Slot
  let assignedIdx = -1;
  for (let i = 0; i < 4; i++) {
    if (!gameState.players[i]) {
      gameState.players[i] = socket.id;
      assignedIdx = i;
      break;
    }
  }

  if (assignedIdx === -1) {
    socket.emit("error", "Game Full");
    socket.disconnect();
    return;
  }

  players[socket.id] = assignedIdx;
  console.log(`Assigned Player ${assignedIdx + 1} to ${socket.id}`);

  // Send Initial State
  socket.emit("player_idx", assignedIdx);

  // Check if 4 players ready to start
  const connectedCount = gameState.players.filter((p) => p !== null).length;
  if (connectedCount === 4 && !gameState.gameActive) {
    console.log("Starting Game!");
    initGame();
    broadcastState();
  } else {
    broadcastState();
  }

  // Handle Profile Update
  socket.on("joinGame", (profile) => {
    const pIdx = players[socket.id];
    if (pIdx !== undefined && profile) {
      console.log(`Player ${pIdx} Joined as ${profile.name}`);
      updatePlayerProfile(pIdx, profile);
      broadcastState();
    }
  });

  socket.on("playCard", (card) => {
    const pIdx = players[socket.id];
    console.log(`Player ${pIdx} playing`, card);
    const result = handlePlay(pIdx, card);

    if (result.success) {
      broadcastState();
    } else {
      socket.emit("error", result.error);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    const pIdx = players[socket.id];
    if (pIdx !== undefined) {
      gameState.players[pIdx] = null;
      delete players[socket.id];

      // Optional: Pause game or Reset?
      // For now, just let re-connects happen or wait.
      // A robust system would keep game paused.
      // Resetting for simplicity if player 1 leaves?
      broadcastState();
    }
  });
});

function broadcastState() {
  // Send customized state to each player
  const connectedSockets = io.sockets.sockets;
  for (const [id, socket] of connectedSockets) {
    const pIdx = players[id];
    if (pIdx !== undefined) {
      socket.emit("gameState", getPublicState(pIdx));
    }
  }
}

const PORT = 3000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on: http://${ip.address()}:${PORT}`);
});
