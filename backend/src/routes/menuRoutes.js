const express = require("express");
const {
    getMenu,
    createMenuItem,
    updateAvailability,
} = require("../controllers/menuController");

const router = express.Router();

router.get("/", getMenu);
router.post("/", createMenuItem);
router.patch("/:id/availability", updateAvailability);

module.exports = router;