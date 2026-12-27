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

        const order = await Order.create({
            user: req.user._id,
            items: orderItems,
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

module.exports = {
    createOrder,
    getMyOrders
};