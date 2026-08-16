import { io } from "socket.io-client";

// The backend is hosted on Render
const URL = "https://chat-app-w8a9.onrender.com";

const socket1 = io(URL, {
  query: { userId: "userA" }
});

socket1.on("connect", () => {
  console.log("Socket A connected:", socket1.id);
});

socket1.on("connect_error", (err) => {
  console.log("Socket A connect_error:", err.message);
});

socket1.on("getOnlineUsers", (users) => {
  console.log("Socket A received online users:", users);
  
  if (users.includes("userA") && users.includes("userB")) {
    console.log("SUCCESS! Both users are online.");
    setTimeout(() => {
        socket1.disconnect();
        socket2.disconnect();
        process.exit(0);
    }, 1000);
  }
});

const socket2 = io(URL, {
    query: { userId: "userB" }
});

socket2.on("connect", () => {
    console.log("Socket B connected:", socket2.id);
});

socket2.on("getOnlineUsers", (users) => {
    console.log("Socket B received online users:", users);
});
