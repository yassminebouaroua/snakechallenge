const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "CHANGE_THIS_ADMIN_PASSWORD";

app.use(express.static(path.join(__dirname, "public")));
app.get("/", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

let phase = "waiting"; // waiting | running | finished
let deadline = null;
let players = new Map();
let timer = null;

function publicState() {
  return {
    phase,
    deadline,
    players: [...players.values()]
      .sort((a, b) => b.bestScore - a.bestScore || a.name.localeCompare(b.name))
      .map(p => ({ id: p.id, name: p.name, bestScore: p.bestScore }))
  };
}
function broadcast() { io.emit("state", publicState()); }

function finishCompetition() {
  if (phase !== "running") return;
  phase = "finished";
  deadline = null;
  clearTimeout(timer);
  timer = null;
  broadcast();
  io.emit("finished");
}

io.on("connection", socket => {
  socket.emit("state", publicState());

  socket.on("join", ({ id, name } = {}, ack = () => {}) => {
    if (phase === "finished") return ack({ ok: false, error: "المسابقة سالات." });
    const cleanName = String(name || "").trim().slice(0, 18);
    const cleanId = String(id || "").slice(0, 80);
    if (!cleanName || !cleanId) return ack({ ok: false, error: "دخل الاسم ديالك." });

    const existing = players.get(cleanId);
    if (existing) {
      existing.name = cleanName;
      existing.socketId = socket.id;
    } else {
      players.set(cleanId, { id: cleanId, name: cleanName, bestScore: 0, socketId: socket.id });
    }
    socket.data.playerId = cleanId;
    ack({ ok: true, state: publicState() });
    broadcast();
  });

  socket.on("score", score => {
    if (phase !== "running" || Date.now() >= deadline) return;
    const player = players.get(socket.data.playerId);
    if (!player) return;
    const value = Math.max(0, Math.min(100000, Math.floor(Number(score) || 0)));
    if (value > player.bestScore) {
      player.bestScore = value;
      broadcast();
    }
  });

  socket.on("admin:start", password => {
    if (password !== ADMIN_PASSWORD) return socket.emit("admin:error", "كلمة السر غير صحيحة.");
    if (phase === "running") return;
    if (phase === "finished") return socket.emit("admin:error", "دير Reset قبل ما تبدا مسابقة جديدة.");
    phase = "running";
    deadline = Date.now() + 60000;
    broadcast();
    io.emit("started", { deadline });
    timer = setTimeout(finishCompetition, 60000);
  });

  socket.on("admin:reset", password => {
    if (password !== ADMIN_PASSWORD) return socket.emit("admin:error", "كلمة السر غير صحيحة.");
    clearTimeout(timer);
    timer = null;
    phase = "waiting";
    deadline = null;
    players = new Map();
    broadcast();
    io.emit("reset");
  });

  socket.on("disconnect", () => {
    // Keep registered players and their scores if they briefly disconnect.
  });
});

server.listen(PORT, () => console.log(`Snake Challenge listening on ${PORT}`));
