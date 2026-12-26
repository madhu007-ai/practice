const router = require("express").Router();
const { getSales } = require("../controllers/analyticsController");
const { requireRole } = require("../middleware/auth");

router.get("/sales", requireRole("admin"), getSales);

module.exports = router;