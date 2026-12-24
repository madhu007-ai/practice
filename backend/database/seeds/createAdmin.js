require("dotenv").config();
const bcrypt = require("bcrypt");
const pool = require("../../src/config/db");

async function createAdmin() {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await pool.query(
        `INSERT INTO users (restaurant_id, name, email, password_hash, role)
     VALUES (1, 'Admin', 'admin@threebits.com', $1, 'admin')`,
        [hash]
    );
    console.log("Admin created");
    await pool.end();
}

createAdmin();