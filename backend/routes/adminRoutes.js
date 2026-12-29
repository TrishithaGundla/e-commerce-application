const express = require("express");
const router = express.Router();

const User = require("../models/user");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Category = require("../models/Category");
const authenticateUser = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const adminOnly = [authenticateUser, authorizeRoles("admin")];
const publicUser = "-password";
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.get("/dashboard", adminOnly, async (req, res) => {
    try {
        const [customers, sellers, products, orders, recentOrders, recentUsers, productStats] =
            await Promise.all([
                User.countDocuments({ role: "customer" }),
                User.countDocuments({ role: "seller" }),
                Product.countDocuments(),
                Order.countDocuments(),
                Order.find().populate("user", "firstName lastName email")
                    .sort({ createdAt: -1 }).limit(8).lean(),
                User.find({ role: { $in: ["customer", "seller"] } })
                    .select(publicUser).sort({ createdAt: -1 }).limit(8).lean(),
                Product.aggregate([
                    { $group: { _id: "$category", count: { $sum: 1 }, stock: { $sum: "$stock" } } },
                    { $sort: { _id: 1 } }
                ])
            ]);
        res.status(200).json({
            success: true,
            stats: { customers, sellers, products, orders },
            recentOrders, recentUsers, productStats
        });
    } catch (error) {
        console.error("Admin Dashboard Error:", error);
        res.status(500).json({ success: false, message: "Unable to load admin dashboard" });
    }
});

router.get("/customers", adminOnly, async (req, res) => {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = { role: "customer" };
    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }];
    }
    const customers = await User.find(filter).select(publicUser).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, customers });
});

router.get("/customers/:id", adminOnly, async (req, res) => {
    const customer = await User.findOne({ _id: req.params.id, role: "customer" })
        .select(publicUser).lean();
    if (!customer) return res.status(404).json({ success: false, message: "Customer not found" });
    const orders = await Order.find({ user: customer._id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, customer, orders });
});

router.patch("/customers/:id/status", adminOnly, async (req, res) => {
    if (typeof req.body.active !== "boolean") {
        return res.status(400).json({ success: false, message: "active must be true or false" });
    }
    const customer = await User.findOneAndUpdate(
        { _id: req.params.id, role: "customer" },
        { $set: { active: req.body.active } },
        { new: true }
    ).select(publicUser);
    if (!customer) return res.status(404).json({ success: false, message: "Customer not found" });
    res.status(200).json({ success: true, customer });
});

router.get("/sellers", adminOnly, async (req, res) => {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = { role: "seller" };
    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        filter.$or = [
            { firstName: regex }, { lastName: regex }, { email: regex }, { storeName: regex }
        ];
    }
    const sellers = await User.find(filter).select(publicUser).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, sellers });
});

router.get("/sellers/:id", adminOnly, async (req, res) => {
    const seller = await User.findOne({ _id: req.params.id, role: "seller" })
        .select(publicUser).lean();
    if (!seller) return res.status(404).json({ success: false, message: "Seller not found" });
    const products = await Product.find({ seller: seller._id }).sort({ createdAt: -1 }).lean();
    const productIds = products.map(product => product._id);
    const orders = productIds.length
        ? await Order.find({ "items.product": { $in: productIds } })
            .populate("user", "firstName lastName email").sort({ createdAt: -1 }).lean()
        : [];
    res.status(200).json({ success: true, seller, products, orders });
});

router.patch("/sellers/:id/status", adminOnly, async (req, res) => {
    if (typeof req.body.active !== "boolean") {
        return res.status(400).json({ success: false, message: "active must be true or false" });
    }
    const seller = await User.findOneAndUpdate(
        { _id: req.params.id, role: "seller" },
        { $set: { active: req.body.active } },
        { new: true }
    ).select(publicUser);
    if (!seller) return res.status(404).json({ success: false, message: "Seller not found" });
    res.status(200).json({ success: true, seller });
});

router.get("/products", adminOnly, async (req, res) => {
    const filter = {};
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search) filter.name = { $regex: escapeRegex(search), $options: "i" };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.stock === "out") filter.stock = 0;
    if (req.query.stock === "low") filter.stock = { $gt: 0, $lt: 5 };
    if (req.query.stock === "in") filter.stock = { $gte: 5 };
    const products = await Product.find(filter)
        .populate("seller", "firstName lastName email storeName")
        .sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, products });
});

router.put("/products/:id", adminOnly, async (req, res) => {
    const allowed = ["name", "description", "category", "subcategory", "type", "price", "image", "stock"];
    const updates = {};
    for (const field of allowed) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) updates[field] = req.body[field];
    }
    if (!Object.keys(updates).length) {
        return res.status(400).json({ success: false, message: "No product fields provided" });
    }
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id, { $set: updates }, { new: true, runValidators: true }
        );
        if (!product) return res.status(404).json({ success: false, message: "Product not found" });
        res.status(200).json({ success: true, product });
    } catch (error) {
        res.status(error.name === "ValidationError" ? 400 : 500).json({
            success: false,
            message: error.message || "Unable to update product"
        });
    }
});

router.delete("/products/:id", adminOnly, async (req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.status(200).json({ success: true, message: "Product deleted" });
});

router.get("/orders", adminOnly, async (req, res) => {
    const status = req.query.status;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = {};
    if (status) filter.orderStatus = status;
    const orders = await Order.find(filter)
        .populate("user", "firstName lastName email").sort({ createdAt: -1 }).lean();
    const filtered = search ? orders.filter(order => {
        const idMatch = String(order._id).includes(search);
        const customer = order.user;
        const customerMatch = customer && [
            customer.firstName, customer.lastName, customer.email
        ].some(value => String(value || "").toLowerCase().includes(search.toLowerCase()));
        return idMatch || customerMatch;
    }) : orders;
    res.status(200).json({ success: true, orders: filtered });
});

router.get("/categories", adminOnly, async (req, res) => {
    const categories = await Category.find().sort({ name: 1 }).lean();
    const productCategories = await Product.distinct("category");
    const names = [...new Set([
        ...categories.map(category => category.name),
        ...productCategories
    ])].sort();
    res.status(200).json({ success: true, categories: names.map(name => ({ name })) });
});

router.post("/categories", adminOnly, async (req, res) => {
    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ success: false, message: "Category name is required" });
    if (await Category.findOne({ name }) || await Product.exists({ category: name })) {
        return res.status(409).json({ success: false, message: "Category already exists" });
    }
    const category = await Category.create({ name });
    res.status(201).json({ success: true, category });
});

router.put("/categories/:name", adminOnly, async (req, res) => {
    const oldName = decodeURIComponent(req.params.name);
    const newName = String(req.body.name || "").trim();
    if (!newName) return res.status(400).json({ success: false, message: "Category name is required" });
    if (oldName === newName) return res.status(200).json({ success: true });
    if (await Category.findOne({ name: newName }) || await Product.exists({ category: newName })) {
        return res.status(409).json({ success: false, message: "New category already exists" });
    }
    await Product.updateMany({ category: oldName }, { $set: { category: newName } });
    await Category.findOneAndUpdate(
        { name: oldName }, { $set: { name: newName } }, { upsert: true }
    );
    res.status(200).json({ success: true, message: "Category updated" });
});

router.delete("/categories/:name", adminOnly, async (req, res) => {
    const name = decodeURIComponent(req.params.name);
    if (await Product.exists({ category: name })) {
        return res.status(400).json({
            success: false,
            message: "Category cannot be deleted while products use it"
        });
    }
    await Category.deleteOne({ name });
    res.status(200).json({ success: true, message: "Category deleted" });
});

module.exports = router;
