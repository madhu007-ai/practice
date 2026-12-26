const { io } = require("socket.io-client");

const socket = io("http://localhost:5000", { auth: { trackingId: process.env.TRACKING_ID } });

socket.on("connect", () => console.log("Customer connected"));
socket.on("connect_error", (e) => console.log("Error:", e.message));
socket.on("order:status", (order) => console.log("YOUR ORDER IS NOW:", order.status));