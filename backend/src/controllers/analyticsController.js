const pool = require("../config/db");

async function getSales(req, res) {
    try {
        const daily = await pool.query(
            `SELECT to_char(p.paid_at AT TIME ZONE 'Asia/Kathmandu', 'YYYY-MM-DD') AS day,
              COUNT(*)::int AS orders, SUM(p.amount) AS revenue
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       JOIN restaurant_tables t ON t.id = o.table_id
       WHERE t.restaurant_id = $1
       GROUP BY day ORDER BY day DESC LIMIT 30`,
            [req.user.restaurantId]
        );
        const items = await pool.query(
            `SELECT m.name, SUM(i.quantity)::int AS sold
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       JOIN restaurant_tables t ON t.id = o.table_id
       JOIN order_items i ON i.order_id = o.id
       JOIN menu_items m ON m.id = i.menu_item_id
       WHERE t.restaurant_id = $1
       GROUP BY m.id ORDER BY sold DESC`,
            [req.user.restaurantId]
        );
        res.json({ success: true, data: { daily: daily.rows, items: items.rows } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not load sales" });
    }
}

module.exports = { getSales };