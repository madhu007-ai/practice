const router = require("express").Router();
const {
    createOrder,
    getKitchenOrders,
    updateOrderStatus,
} = require("../controllers/orderController");
const { requireRole } = require("../middleware/auth");

router.post("/", createOrder);
router.get("/", requireRole("admin", "kitchen"), getKitchenOrders);
router.patch("/:id/status", requireRole("admin", "kitchen"), updateOrderStatus);

module.exports = router;