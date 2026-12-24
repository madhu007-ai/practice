const express = require("express");
const { createTable, getTableByToken } = require("../controllers/tableController");
const { requireRole } = require("../middleware/auth");

const router = express.Router();

router.post("/", requireRole("admin"), createTable);
router.get("/:token", getTableByToken);

module.exports = router;