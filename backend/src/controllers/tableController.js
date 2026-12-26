const crypto = require("crypto");
const QRCode = require("qrcode");
const pool = require("../config/db");

async function createTable(req, res) {
    const { table_number } = req.body ?? {};
    if (!Number.isInteger(table_number) || table_number < 1) {
        return res.status(400).json({ success: false, message: "Valid table_number is required" });
    }

    try {
        const token = crypto.randomBytes(16).toString("hex");
        const result = await pool.query(
            `INSERT INTO restaurant_tables (restaurant_id, table_number, qr_token)
       VALUES ($1, $2, $3) RETURNING *`,
            [req.user.restaurantId, table_number, token]
        );
        const qr_code = await QRCode.toDataURL(`${process.env.CLIENT_URL || "http://localhost:5173"}/table/${token}`);
        res.status(201).json({ success: true, data: { ...result.rows[0], qr_code } });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({ success: false, message: "Table already exists" });
        }
        console.error(error);
        res.status(500).json({ success: false, message: "Could not create table" });
    }
}

async function getTableByToken(req, res) {
    try {
        const result = await pool.query(
            "SELECT table_number, restaurant_id FROM restaurant_tables WHERE qr_token = $1",
            [req.params.token]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: "Invalid QR code" });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not check QR code" });
    }
}

module.exports = { createTable, getTableByToken };