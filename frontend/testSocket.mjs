import { io } from "socket.io-client";

const socket1 = io("http://localhost:5001", {
  query: { userId: "user123" }
});

socket1.on("connect", () => {
  console.log("Socket 1 connected:", socket1.id);
});

socket1.on("connect_error", (err) => {
  console.log("Socket 1 connect_error:", err.message);
});

socket1.on("getOnlineUsers", (users) => {
  console.log("Online users:", users);
  
  const socket2 = io("http://localhost:5001", {
    query: { userId: "user456" }
  });

  socket2.on("connect", () => {
    console.log("Socket 2 connected:", socket2.id);
  });
  
  socket2.on("getOnlineUsers", (users2) => {
    console.log("Online users (socket2):", users2);
    setTimeout(() => {
        socket1.disconnect();
        socket2.disconnect();
        process.exit(0);
    }, 1000);
  });
});
