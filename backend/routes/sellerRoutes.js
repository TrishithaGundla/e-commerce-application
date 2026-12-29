const express = require("express");
const router = express.Router();
const multer = require("multer");

const Product = require("../models/Product");
const Order = require("../models/Order");
const authenticateUser = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const sellerOnly = [authenticateUser, authorizeRoles("seller")];
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (!file.mimetype.startsWith("image/")) {
            return callback(new Error("Only image files are allowed"));
        }
        callback(null, true);
    }
});

const productFields = [
    "name", "description", "category", "subcategory", "type",
    "price", "image", "stock"
];

const pickProductFields = body => {
    const updates = {};
    for (const field of productFields) {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
            updates[field] = body[field];
        }
    }
    return updates;
};

const ownedProductIds = async sellerId => {
    const products = await Product.find({ seller: sellerId }).select("_id").lean();
    return products.map(product => product._id);
};

const sellerOrderView = (order, sellerProductIds) => {
    const owned = new Set(sellerProductIds.map(String));
    const items = (order.items || []).filter(item =>
        owned.has(String(item.product))
    );
    const sellerSubtotal = items.reduce((sum, item) =>
        sum + Number(item.price) * Number(item.quantity), 0
    );

    return {
        _id: order._id,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        items,
        shippingAddress: order.shippingAddress,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        sellerSubtotal,
        sellerItemCount: items.reduce((sum, item) => sum + Number(item.quantity), 0)
    };
};

router.post("/upload-image", sellerOnly, upload.single("image"), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: "Please choose an image" });
    }
    res.status(200).json({
        success: true,
        image: `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`
    });
});

router.get("/products", sellerOnly, async (req, res) => {
    try {
        const products = await Product.find({ seller: req.user._id }).sort({ createdAt: -1 }).lean();
        res.status(200).json({ success: true, products });
    } catch (error) {
        console.error("Seller Products Error:", error);
        res.status(500).json({ success: false, message: "Unable to fetch seller products" });
    }
});

router.post("/products", sellerOnly, async (req, res) => {
    try {
        const product = new Product({
            ...pickProductFields(req.body),
            seller: req.user._id
        });
        await product.save();
        res.status(201).json({ success: true, product });
    } catch (error) {
        console.error("Seller Add Product Error:", error);
        res.status(error.name === "ValidationError" ? 400 : 500).json({
            success: false,
            message: error.name === "ValidationError" ? error.message : "Unable to add product"
        });
    }
});

router.put("/products/:id", sellerOnly, async (req, res) => {
    try {
        const updates = pickProductFields(req.body);
        if (!Object.keys(updates).length) {
            return res.status(400).json({ success: false, message: "No product fields provided" });
        }
        const product = await Product.findOneAndUpdate(
            { _id: req.params.id, seller: req.user._id },
            { $set: updates },
            { new: true, runValidators: true }
        );
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found or not owned by this seller" });
        }
        res.status(200).json({ success: true, product });
    } catch (error) {
        console.error("Seller Update Product Error:", error);
        res.status(error.name === "ValidationError" ? 400 : 500).json({
            success: false,
            message: error.name === "ValidationError" ? error.message : "Unable to update product"
        });
    }
});

router.delete("/products/:id", sellerOnly, async (req, res) => {
    try {
        const product = await Product.findOneAndDelete({
            _id: req.params.id,
            seller: req.user._id
        });
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found or not owned by this seller" });
        }
        res.status(200).json({ success: true, message: "Product deleted" });
    } catch (error) {
        console.error("Seller Delete Product Error:", error);
        res.status(500).json({ success: false, message: "Unable to delete product" });
    }
});

router.get("/orders", sellerOnly, async (req, res) => {
    try {
        const productIds = await ownedProductIds(req.user._id);
        if (!productIds.length) {
            return res.status(200).json({ success: true, orders: [] });
        }
        const orders = await Order.find({
            "items.product": { $in: productIds }
        }).sort({ createdAt: -1 }).lean();
        res.status(200).json({
            success: true,
            orders: orders.map(order => sellerOrderView(order, productIds))
        });
    } catch (error) {
        console.error("Seller Orders Error:", error);
        res.status(500).json({ success: false, message: "Unable to fetch seller orders" });
    }
});

router.get("/dashboard", sellerOnly, async (req, res) => {
    try {
        const products = await Product.find({ seller: req.user._id }).sort({ createdAt: -1 }).lean();
        const productIds = products.map(product => product._id);
        const orders = productIds.length
            ? await Order.find({ "items.product": { $in: productIds } }).sort({ createdAt: -1 }).lean()
            : [];
        res.status(200).json({
            success: true,
            products,
            orders: orders.map(order => sellerOrderView(order, productIds)),
            profile: {
                id: req.user._id,
                firstName: req.user.firstName,
                lastName: req.user.lastName,
                email: req.user.email,
                role: "seller",
                phone: req.user.phone,
                storeName: req.user.storeName,
                storeDescription: req.user.storeDescription
            }
        });
    } catch (error) {
        console.error("Seller Dashboard Error:", error);
        res.status(500).json({ success: false, message: "Unable to fetch seller dashboard" });
    }
});

module.exports = router;
