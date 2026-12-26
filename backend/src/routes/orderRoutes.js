const router = require("express").Router();
const {
    createOrder,
    getKitchenOrders,
    updateOrderStatus,
    trackOrder,
} = require("../controllers/orderController");
const { payOrder, getBill } = require("../controllers/billingController");
const { requireRole } = require("../middleware/auth");

router.post("/", createOrder);
router.get("/track/:trackingId", trackOrder);
router.get("/track/:trackingId/bill", getBill);
router.get("/", requireRole("admin", "kitchen"), getKitchenOrders);
router.patch("/:id/status", requireRole("admin", "kitchen"), updateOrderStatus);
router.post("/:id/payment", requireRole("admin"), payOrder);

module.exports = router;