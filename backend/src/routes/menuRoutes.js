const express = require("express");
const { requireRole } = require("../middleware/auth");
const {
    getMenu,
    createMenuItem,
    updateAvailability,
} = require("../controllers/menuController");

const router = express.Router();

router.get("/", getMenu);
router.post("/", createMenuItem);
router.patch("/:id/availability", updateAvailability);
router.post("/", requireRole("admin"), createMenuItem);
router.patch("/:id/availability", requireRole("admin", "kitchen"), updateAvailability);

module.exports = router;