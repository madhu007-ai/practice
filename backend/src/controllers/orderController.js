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

module.exports = { createOrder };