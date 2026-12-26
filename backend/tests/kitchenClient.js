const { io } = require("socket.io-client");

async function start() {
    const res = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@threebits.com", password: process.env.ADMIN_PASSWORD }),
    });
    const { token } = await res.json();
    const socket = io("http://localhost:5000", { auth: { token } });

    socket.on("connect", () => console.log("Kitchen connected"));
    socket.on("connect_error", (e) => console.log("Error:", e.message));
    socket.on("order:new", (order) => console.log("NEW ORDER:", order));
}

start();