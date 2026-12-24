const pool = require("../config/db");

async function getMenu(req, res) {
    try {
        const result = await pool.query(`
      SELECT i.id, i.name, i.description, i.price, i.is_available,
             c.name AS category
      FROM menu_items i
      JOIN menu_categories c ON c.id = i.category_id
      ORDER BY c.name, i.name
    `);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not load menu" });
    }
}
async function createMenuItem(req, res) {
    const { category_id, name, description, price } = req.body ?? {};

    if (!Number.isInteger(category_id) || typeof name !== "string" ||
        !name.trim() || typeof price !== "number" || price < 0) {
        return res.status(400).json({ success: false, message: "Valid category_id, name and price are required" });
    }

    try {
        const result = await pool.query(
            `INSERT INTO menu_items (category_id, name, description, price)
       VALUES ($1, $2, $3, $4) RETURNING *`,
            [category_id, name.trim(), description, price]
        );
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not create item" });
    }
}
async function updateAvailability(req, res) {
    const id = Number(req.params.id);
    const { is_available } = req.body ?? {};

    if (!Number.isInteger(id) || typeof is_available !== "boolean") {
        return res.status(400).json({ success: false, message: "Valid id and is_available are required" });
    }

    try {
        const result = await pool.query(
            "UPDATE menu_items SET is_available = $1 WHERE id = $2 RETURNING *",
            [is_available, id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: "Item not found" });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not update item" });
    }
}
module.exports = { getMenu, createMenuItem, updateAvailability };