require("dotenv").config({ quiet: true });
const request = require("supertest");
const app = require("../src/app");
const pool = require("../src/config/db");

afterAll(() => pool.end());

test("menu loads", async () => {
  const res = await request(app).get("/api/menu");
  expect(res.status).toBe(200);
  expect(Array.isArray(res.body.data)).toBe(true);
});

test("adding food without login is blocked", async () => {
  const res = await request(app).post("/api/menu").send({});
  expect(res.status).toBe(401);
});

test("empty order is rejected", async () => {
  const res = await request(app).post("/api/orders").send({});
  expect(res.status).toBe(400);
});

test("fake QR code is rejected", async () => {
  const res = await request(app).get("/api/tables/fake-token");
  expect(res.status).toBe(404);
});

test("marking food sold out without login is blocked", async () => {
  const res = await request(app).patch("/api/menu/1/availability").send({});
  expect(res.status).toBe(401);
});