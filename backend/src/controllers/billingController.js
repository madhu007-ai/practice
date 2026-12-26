const pool = require("../config/db");

async function payOrder(req, res) {
    const id = Number(req.params.id);
    const { method } = req.body ?? {};
    if (!Number.isInteger(id) || !["cash", "card", "qr"].includes(method)) {
        return res.status(400).json({ success: false, message: "Invalid id or method" });
    }

    try {
        const result = await pool.query(
            `INSERT INTO payments (order_id, method, amount, received_by)
       SELECT o.id, $1, o.total, $2
       FROM orders o JOIN restaurant_tables t ON t.id = o.table_id
       WHERE o.id = $3 AND t.restaurant_id = $4 AND o.status <> 'cancelled'
       RETURNING *`,
            [method, req.user.userId, id, req.user.restaurantId]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: "Order not found or cancelled" });
        }
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({ success: false, message: "Order already paid" });
        }
        console.error(error);
        res.status(500).json({ success: false, message: "Could not record payment" });
    }
}

module.exports = { payOrder };