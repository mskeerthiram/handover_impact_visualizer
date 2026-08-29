const http = require("http");
const { Server } = require("socket.io");
const buildApp = require("./app");
const { getStateSnapshot } = require("./engine/replayController");

const PORT = process.env.PORT || 5000;

const io = new Server(http.createServer(), {
  cors: { origin: "http://localhost:5173" }
});

const app = buildApp(io);
const server = http.createServer(app);

// Attach socket.io to the same HTTP server as Express
io.attach(server);

io.on("connection", socket => {
  console.log(`Client connected: ${socket.id}`);
  // Send current snapshot immediately so a reconnecting client
  // doesn't have to wait for the next tick.
  socket.emit("state:snapshot", getStateSnapshot());

  socket.on("disconnect", () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
