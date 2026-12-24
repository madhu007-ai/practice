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

module.exports = { getMenu };