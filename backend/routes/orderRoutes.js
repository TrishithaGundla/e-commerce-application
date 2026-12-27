const express = require("express");
const router = express.Router();

const authenticateUser = require("../middleware/authMiddleware");

const {
    createOrder,
    getMyOrders
} = require("../controllers/orderController");

router.post("/", authenticateUser, createOrder);

router.get("/my-orders", authenticateUser, getMyOrders);

module.exports = router;