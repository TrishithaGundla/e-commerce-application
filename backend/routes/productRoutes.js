const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const authenticateUser = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// Add a product
router.post("/add", authenticateUser, authorizeRoles("seller"), async (req, res) => {
    try {
        const product = new Product({
            ...req.body,
            seller: req.user._id
        });

        await product.save();

        res.status(201).json({
            message: "Product added successfully!",
            product
        });
    } catch (error) {
        console.log("Add Product Error:", error);

        res.status(error.name === "ValidationError" ? 400 : 500).json({
            message: "Failed to add product",
            error: error.message
        });
    }
});

// Paginated storefront browsing. The original list endpoint remains available.
router.get("/browse", async (req, res) => {
    try {
        const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
        const limit = Math.max(1, Math.min(48, Number.parseInt(req.query.limit, 10) || 12));
        const filter = {};
        const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";
        if (search) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
        if (typeof req.query.category === "string" && req.query.category) filter.category = req.query.category;
        if (req.query.subcategory !== undefined && req.query.subcategory !== "") {
            const allowed = filter.category === "Fashion" ? ["Men", "Women", "Kids", "Accessories"]
                : filter.category === "Footwear" ? Object.keys(Product.footwearTypes) : [];
            if (!allowed.includes(req.query.subcategory)) {
                return res.status(400).json({ message: "Choose a valid subcategory for the category." });
            }
            filter.subcategory = req.query.subcategory;
        }
        if (req.query.type !== undefined && req.query.type !== "") {
            const allowed = filter.category === "Footwear" ? Product.footwearTypes[filter.subcategory] : null;
            if (!allowed?.includes(req.query.type)) {
                return res.status(400).json({ message: "Choose a valid footwear type for the subcategory." });
            }
            filter.type = req.query.type;
        }
        const min = req.query.minPrice === undefined || req.query.minPrice === "" ? null : Number(req.query.minPrice);
        const max = req.query.maxPrice === undefined || req.query.maxPrice === "" ? null : Number(req.query.maxPrice);
        if ((min !== null && (!Number.isFinite(min) || min < 0)) ||
            (max !== null && (!Number.isFinite(max) || max < 0)) ||
            (min !== null && max !== null && min > max)) {
            return res.status(400).json({ message: "Enter a valid price range." });
        }
        if (min !== null || max !== null) {
            filter.price = {};
            if (min !== null) filter.price.$gte = min;
            if (max !== null) filter.price.$lte = max;
        }
        const sort = req.query.sort === "price-asc" ? { price: 1, _id: 1 }
            : req.query.sort === "price-desc" ? { price: -1, _id: 1 } : { _id: -1 };
        const [products, total, categories] = await Promise.all([
            Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
            Product.countDocuments(filter),
            Product.distinct("category")
        ]);
        res.json({ products, total, page, pages: Math.max(1, Math.ceil(total / limit)), categories: categories.sort() });
    } catch (error) {
        console.error("Browse products failed:", error.message);
        res.status(500).json({ message: "Could not load products." });
    }
});

router.get("/:id", async (req, res) => {
    if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
        return res.status(400).json({ message: "Invalid product ID." });
    }
    try {
        const product = await Product.findById(req.params.id).lean();
        if (!product) return res.status(404).json({ message: "Product not found." });
        res.json(product);
    } catch (error) {
        console.error("Fetch product failed:", error.message);
        res.status(500).json({ message: "Could not load product." });
    }
});

// Get all products
router.get("/", async (req, res) => {
    try {
        const products = await Product.find();

        res.status(200).json(products);
    } catch (error) {
        console.log("Fetch Products Error:", error);

        res.status(500).json({
            message: "Failed to fetch products"
        });
    }
});

module.exports = router;
