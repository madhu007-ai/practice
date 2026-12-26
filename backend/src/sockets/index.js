const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

function setupSockets(server) {
    const io = new Server(server, {
        cors: { origin: process.env.CLIENT_URL || "http://localhost:5173" },
    });

    io.use(async (socket, next) => {
        const { token, trackingId } = socket.handshake.auth;
        try {
            if (token) {
                const user = jwt.verify(token, process.env.JWT_SECRET);
                if (!["admin", "kitchen"].includes(user.role)) throw new Error();
                socket.data.room = `kitchen:${user.restaurantId}`;
            } else {
                const result = await pool.query("SELECT id FROM orders WHERE request_id = $1", [trackingId]);
                if (result.rowCount === 0) throw new Error();
                socket.data.room = `order:${result.rows[0].id}`;
            }
            next();
        } catch {
            next(new Error("Not allowed"));
        }
    });

    io.on("connection", (socket) => socket.join(socket.data.room));
    return io;
}

module.exports = setupSockets;