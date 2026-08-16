import { io } from "socket.io-client";

const socket1 = io("http://localhost:5001", {
  query: { userId: "localUserA" }
});

socket1.on("connect", () => {
  console.log("Local Socket A connected:", socket1.id);
});

socket1.on("connect_error", (err) => {
  console.log("Local Socket A connect_error:", err.message);
});

socket1.on("getOnlineUsers", (users) => {
  console.log("Local Socket A received online users:", users);
  
  if (users.includes("localUserA") && users.includes("localUserB")) {
    console.log("SUCCESS! Both local users are online.");
    setTimeout(() => {
        socket1.disconnect();
        socket2.disconnect();
        process.exit(0);
    }, 1000);
  }
});

const socket2 = io("http://localhost:5001", {
    query: { userId: "localUserB" }
});

socket2.on("connect", () => {
    console.log("Local Socket B connected:", socket2.id);
});

socket2.on("getOnlineUsers", (users) => {
    console.log("Local Socket B received online users:", users);
});
