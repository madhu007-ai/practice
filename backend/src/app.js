const express = require("express");
const pool = require("./config/db");

const app = express();
app.use(express.json()); // reads JSON request bodies

app.get("/api/health", (req, res) => {
    res.status(200).json({ success: true, message: "Three Bits API is running" });
});
app.get("/api/health/db", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.json({ success: true, time: result.rows[0].now });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Database connection failed" });
    }
});
module.exports = app;