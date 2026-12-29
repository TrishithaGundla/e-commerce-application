const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");

const createOrder = async (req, res) => {
    const updatedProducts = [];

    try {
        const { items, shippingAddress, paymentMethod } = req.body;

        // Validate request
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your order must contain at least one product."
            });
        }

        if (paymentMethod !== "COD") {
            return res.status(400).json({
                success: false,
                message: "Only Cash on Delivery is available."
            });
        }

        const requiredFields = [
            "fullName",
            "mobile",
            "house",
            "street",
            "city",
            "state",
            "postalCode",
            "country"
        ];

        if (
            !shippingAddress ||
            requiredFields.some(field =>
                !String(shippingAddress[field] || "").trim()
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a complete delivery address."
            });
        }

        // Reject invalid or duplicate product entries
        const productIds = items.map(item => String(item.product));

        if (
            productIds.some(id => !mongoose.Types.ObjectId.isValid(id)) ||
            new Set(productIds).size !== productIds.length
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or duplicate products in your order."
            });
        }

        let subtotal = 0;
        const orderItems = [];

        for (const item of items) {
            const quantity = Number(item.quantity);

            if (!Number.isInteger(quantity) || quantity < 1) {
                throw new Error("Invalid product quantity.");
            }

            const product = await Product.findById(item.product);

            if (!product) {
                throw new Error("One of the products no longer exists.");
            }

            if (product.stock < quantity) {
                throw new Error(
                    `Insufficient stock for ${product.name}. Available stock: ${product.stock}.`
                );
            }

            // Atomically reduce stock only if enough stock remains.
            const stockUpdate = await Product.updateOne(
                {
                    _id: product._id,
                    stock: { $gte: quantity }
                },
                {
                    $inc: { stock: -quantity }
                }
            );

            if (stockUpdate.modifiedCount !== 1) {
                throw new Error(
                    `Sorry, ${product.name} is no longer available in the requested quantity.`
                );
            }

            updatedProducts.push({
                productId: product._id,
                quantity
            });

            const itemTotal = product.price * quantity;
            subtotal += itemTotal;

            orderItems.push({
                product: product._id,
                ...(product.seller ? { seller: product.seller } : {}),
                name: product.name,
                image: product.image,
                price: product.price,
                quantity
            });
        }

        // Delivery charge is currently zero.
        // Change this later if you introduce a delivery fee.
        const deliveryCharge = 0;
        const totalAmount = subtotal + deliveryCharge;

        const sellerGroups = new Map();

        for (let index = 0; index < orderItems.length; index++) {
            const item = orderItems[index];
            if (!item.seller) continue;
            const sellerId = String(item.seller);

            if (!sellerGroups.has(sellerId)) {
                sellerGroups.set(sellerId, {
                    seller: item.seller,
                    items: [],
                    status: "Placed",
                    history: [
                        {
                            status: "Placed",
                            changedAt: new Date(),
                            changedBy: req.user._id
                        }
                    ]
                });
            }

            sellerGroups.get(sellerId).items.push(item.product);
        }

        const fulfillments = Array.from(sellerGroups.values());
        
        const order = await Order.create({
            user: req.user._id,
            items: orderItems,
            fulfillments,
            shippingAddress: {
                fullName: shippingAddress.fullName.trim(),
                mobile: shippingAddress.mobile.trim(),
                house: shippingAddress.house.trim(),
                street: shippingAddress.street.trim(),
                landmark: (shippingAddress.landmark || "").trim(),
                city: shippingAddress.city.trim(),
                state: shippingAddress.state.trim(),
                postalCode: shippingAddress.postalCode.trim(),
                country: shippingAddress.country.trim()
            },
            subtotal,
            deliveryCharge,
            totalAmount,
            paymentMethod: "COD",
            paymentStatus: "Pending",
            orderStatus: "Placed"
        });

        return res.status(201).json({
            success: true,
            message: "Your order has been placed successfully!",
            order
        });

    } catch (error) {
        console.error("Create Order Error:", error);

        // Restore stock if anything failed after stock was reduced.
        for (const item of updatedProducts.reverse()) {
            try {
                await Product.updateOne(
                    { _id: item.productId },
                    { $inc: { stock: item.quantity } }
                );
            } catch (rollbackError) {
                console.error(
                    "Stock restoration failed:",
                    rollbackError
                );
            }
        }

        return res.status(400).json({
            success: false,
            message: error.message || "Unable to place your order."
        });
    }
};

const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.user._id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            orders
        });

    } catch (error) {
        console.error("Get Orders Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch your orders."
        });
    }
};

// Get orders belonging to the logged-in seller
const getSellerOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            "fulfillments.seller": req.user._id
        })
            .populate("user", "firstName lastName email")
            .sort({ createdAt: -1 });

        const sellerOrders = orders.map(order => {
            const fulfillment = order.fulfillments.find(
                group =>
                    String(group.seller) === String(req.user._id)
            );

            const sellerItems = order.items.filter(
                item =>
                    String(item.seller) === String(req.user._id)
            );

            return {
                _id: order._id,
                customer: order.user,
                shippingAddress: order.shippingAddress,
                paymentMethod: order.paymentMethod,
                paymentStatus: order.paymentStatus,
                createdAt: order.createdAt,
                items: sellerItems,
                fulfillment
            };
        });

        res.status(200).json({
            success: true,
            orders: sellerOrders
        });

    } catch (error) {
        console.error("Get Seller Orders Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch seller orders."
        });
    }
};


// Get details of an order belonging to the logged-in seller
const getSellerOrderDetails = async (req, res) => {
    try {
        const order = await Order.findOne({
            _id: req.params.orderId,
            "fulfillments.seller": req.user._id
        })
            .populate("user", "firstName lastName email")
            .populate("items.product", "name image");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        const fulfillment = order.fulfillments.find(
            group =>
                String(group.seller) === String(req.user._id)
        );

        if (!fulfillment) {
            return res.status(403).json({
                success: false,
                message: "You cannot access this order."
            });
        }

        const sellerItems = order.items.filter(
            item =>
                String(item.seller) === String(req.user._id)
        );

        res.status(200).json({
            success: true,
            order: {
                _id: order._id,
                customer: order.user,
                shippingAddress: order.shippingAddress,
                paymentMethod: order.paymentMethod,
                paymentStatus: order.paymentStatus,
                createdAt: order.createdAt,
                items: sellerItems,
                fulfillment
            }
        });

    } catch (error) {
        console.error("Get Seller Order Details Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch order details."
        });
    }
};


// Update only the logged-in seller's fulfillment status
// Update only the logged-in seller's fulfillment status
const updateSellerOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const { orderId } = req.params;

        const allowedTransitions = {
            Placed: "Confirmed",
            Confirmed: "Packed",
            Packed: "Shipped",
            Shipped: "Out for Delivery",
            "Out for Delivery": "Delivered"
        };

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID."
            });
        }

        // Find the order belonging to this seller.
        const order = await Order.findOne({
            _id: orderId,
            "fulfillments.seller": req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        if (order.orderStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled orders cannot be updated."
            });
        }

        const fulfillment = order.fulfillments.find(
            group =>
                String(group.seller) === String(req.user._id)
        );

        if (!fulfillment) {
            return res.status(403).json({
                success: false,
                message: "You cannot update this order."
            });
        }

        const expectedStatus = allowedTransitions[fulfillment.status];

        if (!expectedStatus || status !== expectedStatus) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. The next allowed status is ${expectedStatus || "none"}.`
            });
        }

        // Update only if the order and this seller's fulfillment
        // still have the statuses we just checked.
        const updateFields = {
            "fulfillments.$.status": status
        };

        const updateOperations = {
            $set: updateFields,
            $push: {
                "fulfillments.$.history": {
                    status,
                    changedAt: new Date(),
                    changedBy: req.user._id
                }
            }
        };

        // Maintain compatibility for orders containing products
        // exclusively from this one seller.
        const allItemsBelongToThisSeller = order.items.every(
            item => String(item.seller) === String(req.user._id)
        );

        if (
            order.fulfillments.length === 1 &&
            allItemsBelongToThisSeller
        ) {
            updateFields.orderStatus = status;
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: orderId,
                orderStatus: { $ne: "Cancelled" },
                fulfillments: {
                    $elemMatch: {
                        seller: req.user._id,
                        status: fulfillment.status
                    }
                }
            },
            updateOperations,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedOrder) {
            return res.status(409).json({
                success: false,
                message: "The order status has changed. Refresh and try again."
            });
        }

        const updatedFulfillment = updatedOrder.fulfillments.find(
            group =>
                String(group.seller) === String(req.user._id)
        );

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully.",
            fulfillment: updatedFulfillment
        });

    } catch (error) {
        console.error("Update Seller Order Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update order status."
        });
    }
};
const cancelMyOrder = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        let cancelledOrder;

        await session.withTransaction(async () => {
            // Find an order belonging to the logged-in customer.
            const existingOrder = await Order.findOne({
                _id: req.params.orderId,
                user: req.user._id
            }).session(session);

            if (!existingOrder) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            // Only orders that have not been confirmed can be cancelled.
            if (existingOrder.orderStatus !== "Placed") {
                const error = new Error(
                    "This order can no longer be cancelled."
                );
                error.statusCode = 400;
                throw error;
            }

            // Do not cancel if any seller has already started processing.
            const sellerHasStartedProcessing =
                existingOrder.fulfillments.some(
                    fulfillment => fulfillment.status !== "Placed"
                );

            if (sellerHasStartedProcessing) {
                const error = new Error(
                    "This order can no longer be cancelled because a seller has started processing it."
                );
                error.statusCode = 400;
                throw error;
            }

            // Atomically mark the order and all seller fulfillments cancelled.
            const updatedOrder = await Order.findOneAndUpdate(
                {
                    _id: existingOrder._id,
                    user: req.user._id,
                    orderStatus: "Placed",
                    fulfillments: {
                        $not: {
                            $elemMatch: {
                                status: { $ne: "Placed" }
                            }
                        }
                    }
                },
                {
                    $set: {
                        orderStatus: "Cancelled",
                        "fulfillments.$[].status": "Cancelled"
                    },
                    $push: {
                        "fulfillments.$[].history": {
                            status: "Cancelled",
                            changedAt: new Date(),
                            changedBy: req.user._id
                        }
                    }
                },
                {
                    new: true,
                    session,
                    runValidators: true
                }
            );

            if (!updatedOrder) {
                const error = new Error(
                    "The order status changed. Please refresh and try again."
                );
                error.statusCode = 409;
                throw error;
            }

            // Restore the stock for every product in the order.
            for (const item of updatedOrder.items) {
                const stockUpdate = await Product.updateOne(
                    { _id: item.product },
                    { $inc: { stock: item.quantity } },
                    { session }
                );

                if (stockUpdate.matchedCount !== 1) {
                    throw new Error(
                        `Unable to restore stock for ${item.name}.`
                    );
                }
            }

            cancelledOrder = updatedOrder;
        });

        return res.status(200).json({
            success: true,
            message: "Your order has been cancelled successfully.",
            order: cancelledOrder
        });

    } catch (error) {
        console.error("Cancel Order Error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Unable to cancel your order."
        });

    } finally {
        await session.endSession();
    }
};

module.exports = {
    createOrder,
    getMyOrders,
    getSellerOrders,
    getSellerOrderDetails,
    updateSellerOrderStatus,
    cancelMyOrder
};