const express = require("express");

const app = express();
app.use(express.json()); // reads JSON request bodies

app.get("/api/health", (req, res) => {
    res.status(200).json({ success: true, message: "Three Bits API is running" });
});

module.exports = app;