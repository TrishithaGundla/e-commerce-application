require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const Product = require("../models/Product");

// Explicit assignments for the existing catalog. Unrecognized names are left unchanged.
const names = {
    Men: ["Men's Casual Shirt", "Men's Denim Jeans", "Men's Polo T-Shirt", "Men's Formal Trousers",
        "Men's Hoodie", "Men's Running Shoes", "Men's Jacket", "Men's Shorts",
        "Men's Casual Shoes", "Men's Track Pants"],
    Women: ["Women's Floral Dress", "Women's Kurti", "Women's Sandals", "Women's Leggings",
        "Women's Ethnic Set", "Women's Denim Jacket", "Women's Sneakers"],
    Accessories: ["Women's Handbag", "Men's Leather Wallet", "Women's Sunglasses", "Men's Sports Watch",
        "Women's Tote Bag", "Women's Scarf", "Women's Earrings", "Men's Belt",
        "Women's Backpack", "Women's Clutch", "Men's Cap", "Women's Watch", "Unisex Sunglasses"],
    Kids: []
};
const assignments = new Map(Object.entries(names).flatMap(([group, list]) => list.map(name => [name, group])));

async function main() {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 12000 });
    const products = await Product.find({
        category: "Fashion", $or: [{ subcategory: { $exists: false } }, { subcategory: null }, { subcategory: "" }]
    }).select("name").lean();
    const operations = [];
    for (const product of products) {
        const subcategory = assignments.get(product.name);
        if (!subcategory) {
            console.log("Needs manual assignment:", product.name);
            continue;
        }
        console.log(product.name, "->", subcategory);
        operations.push({ updateOne: {
            filter: { _id: product._id, category: "Fashion",
                $or: [{ subcategory: { $exists: false } }, { subcategory: null }, { subcategory: "" }] },
            update: { $set: { subcategory } }
        } });
    }
    if (process.argv.includes("--apply") && operations.length) {
        const result = await Product.bulkWrite(operations);
        console.log("Updated:", result.modifiedCount);
    } else {
        console.log("Dry run. Add --apply to write assignments.");
    }
}

main().catch(() => { console.error("Fashion migration failed."); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
