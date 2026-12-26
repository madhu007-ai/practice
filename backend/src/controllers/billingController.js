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
async function getBill(req, res) {
    try {
        const result = await pool.query(
            `SELECT o.id, o.subtotal, o.vat, o.total, (p.id IS NOT NULL) AS paid,
              json_agg(json_build_object('name', m.name, 'quantity', i.quantity,
                                         'unit_price', i.unit_price)) AS items
       FROM orders o
       JOIN order_items i ON i.order_id = o.id
       JOIN menu_items m ON m.id = i.menu_item_id
       LEFT JOIN payments p ON p.order_id = o.id
       WHERE o.request_id::text = $1
       GROUP BY o.id, p.id`,
            [req.params.trackingId]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not load bill" });
    }
}

module.exports = { payOrder, getBill };