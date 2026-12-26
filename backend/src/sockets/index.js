const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

function setupSockets(server) {
    const io = new Server(server, { cors: { origin: "http://localhost:5173" } });

    io.use((socket, next) => {
        try {
            const user = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
            if (!["admin", "kitchen"].includes(user.role)) throw new Error();
            socket.data.user = user;
            next();
        } catch {
            next(new Error("Not allowed"));
        }
    });

    io.on("connection", (socket) => {
        socket.join(`kitchen:${socket.data.user.restaurantId}`);
    });

    return io;
}

module.exports = setupSockets;