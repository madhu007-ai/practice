require("dotenv").config();
const http = require("http");
const app = require("./src/app");
const setupSockets = require("./src/sockets");

const server = http.createServer(app);
app.set("io", setupSockets(server));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));