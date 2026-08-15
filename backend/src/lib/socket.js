import { Server } from "socket.io";
import http from "http";
import express from "express";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [process.env.CLIENT_URL || "http://localhost:5173", "http://localhost:5173"],
    credentials: true,
  },
});

export function getReceiverSocketId(userId) {
  return userSocketMap[userId] || null;
}

// used to store online users
const userSocketMap = {}; // {userId: [socketId]}

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  const userId = socket.handshake.query.userId;
  if (userId && userId !== "undefined") {
    if (!userSocketMap[userId]) userSocketMap[userId] = [];
    userSocketMap[userId].push(socket.id);
  }

  // io.emit() is used to send events to all the connected clients
  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  socket.on("typing", ({ conversationId, toUserIds }) => {
    if (Array.isArray(toUserIds)) {
      toUserIds.forEach(id => {
        const receiverSocketIds = userSocketMap[id] || [];
        receiverSocketIds.forEach(receiverSocketId => {
          io.to(receiverSocketId).emit("typing", { conversationId, userId });
        });
      });
    }
  });

  socket.on("stopTyping", ({ conversationId, toUserIds }) => {
    if (Array.isArray(toUserIds)) {
      toUserIds.forEach(id => {
        const receiverSocketIds = userSocketMap[id] || [];
        receiverSocketIds.forEach(receiverSocketId => {
          io.to(receiverSocketId).emit("stopTyping", { conversationId, userId });
        });
      });
    }
  });

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.id);
    if (userId && userSocketMap[userId]) {
      userSocketMap[userId] = userSocketMap[userId].filter(id => id !== socket.id);
      if (userSocketMap[userId].length === 0) {
        delete userSocketMap[userId];
      }
    }
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

export { io, app, server };
