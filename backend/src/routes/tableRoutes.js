const express = require("express");
const { createTable } = require("../controllers/tableController");
const { requireRole } = require("../middleware/auth");

const router = express.Router();

router.post("/", requireRole("admin"), createTable);   // ← this line

module.exports = router;