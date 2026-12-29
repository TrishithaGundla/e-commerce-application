const express = require("express");
const router = express.Router();

const authenticateUser = require("../middleware/authMiddleware");
const sellerMiddleware = require("../middleware/sellerMiddleware");

const {
    createOrder,
    getMyOrders,
    getSellerOrders,
    getSellerOrderDetails,
    updateSellerOrderStatus,
    cancelMyOrder
} = require("../controllers/orderController");

// Customer routes
router.post("/", authenticateUser, createOrder);
router.get("/my-orders", authenticateUser, getMyOrders);

// Seller routes
router.get(
    "/seller/orders",
    authenticateUser,
    sellerMiddleware,
    getSellerOrders
);

router.get(
    "/seller/orders/:orderId",
    authenticateUser,
    sellerMiddleware,
    getSellerOrderDetails
);

router.patch(
    "/seller/orders/:orderId/status",
    authenticateUser,
    sellerMiddleware,
    updateSellerOrderStatus
);

router.patch("/:orderId/cancel", 
    authenticateUser, 
    cancelMyOrder
);

module.exports = router;