const pool = require("../config/db");

async function createOrder(req, res) {
    const { qr_token, request_id, items } = req.body ?? {};
    const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
    const valid =
        typeof qr_token === "string" && uuid.test(request_id) &&
        Array.isArray(items) && items.length > 0 &&
        items.every((i) => Number.isInteger(i?.menu_item_id) &&
            Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 20) &&
        new Set(items.map((i) => i.menu_item_id)).size === items.length;
    if (!valid) return res.status(400).json({ success: false, message: "Invalid order" });

    let client;
    try {
        client = await pool.connect();
        await client.query("BEGIN");

        const table = (await client.query(
            "SELECT id, restaurant_id FROM restaurant_tables WHERE qr_token = $1", [qr_token]
        )).rows[0];
        if (!table) {
            await client.query("ROLLBACK");
            return res.status(404).json({ success: false, message: "Invalid QR code" });
        }

        const menu = (await client.query(
            `SELECT m.id, m.price FROM menu_items m
       JOIN menu_categories c ON c.id = m.category_id
       WHERE m.id = ANY($1) AND c.restaurant_id = $2 AND m.is_available`,
            [items.map((i) => i.menu_item_id), table.restaurant_id]
        )).rows;
        if (menu.length !== items.length) {
            await client.query("ROLLBACK");
            return res.status(409).json({ success: false, message: "An item is unavailable" });
        }

        // calculate in paisa (whole numbers) to avoid decimal errors
        const prices = new Map(menu.map((m) => [m.id, Math.round(Number(m.price) * 100)]));
        const subtotal = items.reduce((sum, i) => sum + prices.get(i.menu_item_id) * i.quantity, 0);
        const vat = Math.round(subtotal * 0.13);

        const order = (await client.query(
            `INSERT INTO orders (table_id, subtotal, vat, total, request_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [table.id, subtotal / 100, vat / 100, (subtotal + vat) / 100, request_id]
        )).rows[0];

        for (const i of items) {
            await client.query(
                `INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
                [order.id, i.menu_item_id, i.quantity, prices.get(i.menu_item_id) / 100]
            );
        }

        await client.query("COMMIT");
        req.app.get("io").to(`kitchen:${table.restaurant_id}`).emit("order:new", order);
        res.status(201).json({ success: true, data: order });
    } catch (error) {
        if (client) await client.query("ROLLBACK");
        if (error.constraint === "orders_request_id_key") {
            return res.status(409).json({ success: false, message: "Order already placed" });
        }
        console.error(error);
        res.status(500).json({ success: false, message: "Could not place order" });
    } finally {
        client?.release();
    }
}
async function getKitchenOrders(req, res) {
    try {
        const result = await pool.query(
            `SELECT o.id, t.table_number, o.status, o.created_at,
              json_agg(json_build_object('name', m.name, 'quantity', i.quantity)) AS items
       FROM orders o
       JOIN restaurant_tables t ON t.id = o.table_id
       JOIN order_items i ON i.order_id = o.id
       JOIN menu_items m ON m.id = i.menu_item_id
       WHERE t.restaurant_id = $1 AND o.status IN ('pending', 'preparing', 'ready')
       GROUP BY o.id, t.table_number
       ORDER BY o.created_at`,
            [req.user.restaurantId]
        );
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not load orders" });
    }
}
async function updateOrderStatus(req, res) {
    const id = Number(req.params.id);
    const { status } = req.body ?? {};
    const previous = { preparing: "pending", ready: "preparing", completed: "ready" };

    if (!Number.isInteger(id) || !Object.hasOwn(previous, status)) {
        return res.status(400).json({ success: false, message: "Invalid id or status" });
    }

    try {
        const result = await pool.query(
            `WITH updated AS (
         UPDATE orders o SET status = $1
         FROM restaurant_tables t
         WHERE o.id = $2 AND o.table_id = t.id
           AND t.restaurant_id = $3 AND o.status = $4
         RETURNING o.id, o.status
       ), history AS (
         INSERT INTO order_status_history (order_id, status, changed_by)
         SELECT id, status, $5 FROM updated
       )
       SELECT * FROM updated`,
            [status, id, req.user.restaurantId, previous[status], req.user.userId]
        );
        if (result.rowCount === 0) {
            return res.status(409).json({ success: false, message: "Order not found or wrong status" });
        }
        req.app.get("io").to(`order:${id}`).emit("order:status", result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not update order" });
    }
}
async function trackOrder(req, res) {
    try {
        const result = await pool.query(
            "SELECT id, status, total, created_at FROM orders WHERE request_id::text = $1",
            [req.params.trackingId]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not load order" });
    }
}
module.exports = { createOrder, getKitchenOrders, updateOrderStatus, trackOrder };