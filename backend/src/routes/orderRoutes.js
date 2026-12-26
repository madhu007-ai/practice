const router = require("express").Router();
const {
    createOrder,
    getKitchenOrders,
    updateOrderStatus,
    trackOrder,
} = require("../controllers/orderController");
const { requireRole } = require("../middleware/auth");

router.post("/", createOrder);
router.get("/track/:trackingId", trackOrder);
router.get("/", requireRole("admin", "kitchen"), getKitchenOrders);
router.patch("/:id/status", requireRole("admin", "kitchen"), updateOrderStatus);

module.exports = router;