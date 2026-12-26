const express = require("express");
const {
  getMenu,
  createMenuItem,
  updateAvailability,
} = require("../controllers/menuController");
const { requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", getMenu);
router.post("/", requireRole("admin"), createMenuItem);
router.patch("/:id/availability", requireRole("admin", "kitchen"), updateAvailability);

module.exports = router;