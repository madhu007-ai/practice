require("dotenv").config({ quiet: true });
process.env.PGDATABASE = "resturant_test"; // never the real database

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const request = require("supertest");
const app = require("../src/app");
const pool = require("../src/config/db");

app.set("io", { to: () => ({ emit: () => { } }) }); // fake Socket.IO

beforeAll(async () => {
    const db = (await pool.query("SELECT current_database() AS name")).rows[0].name;
    if (!db.endsWith("_test")) throw new Error("Not a test database");

    await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
    const folder = path.join(__dirname, "../database/migrations");
    for (const file of fs.readdirSync(folder).sort()) {
        await pool.query(fs.readFileSync(path.join(folder, file), "utf8"));
    }
    await pool.query(`
    INSERT INTO restaurants (name) VALUES ('Test');
    INSERT INTO menu_categories (restaurant_id, name) VALUES (1, 'Momo');
    INSERT INTO menu_items (category_id, name, price) VALUES (1, 'Chicken Momo', 180);
    INSERT INTO restaurant_tables (restaurant_id, table_number, qr_token)
    VALUES (1, 1, 'test-token');
  `);
});

afterAll(() => pool.end());

const order = {
    qr_token: "test-token",
    request_id: crypto.randomUUID(),
    items: [{ menu_item_id: 1, quantity: 2, price: 1 }], // fake price
};

test("server calculates the total itself", async () => {
    const res = await request(app).post("/api/orders").send(order);
    expect(res.status).toBe(201);
    expect(res.body.data.total).toBe("406.80");
});

test("same order cannot be placed twice", async () => {
    const res = await request(app).post("/api/orders").send(order);
    expect(res.status).toBe(409);
});