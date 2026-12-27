require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const Product = require("../models/Product");

// Assign only the catalog names reviewed for this migration.
const assignments = new Map([
    ["Men's Running Shoes", ["Men", "Running Shoes"]],
    ["Men's Formal Shoes", ["Men", "Shoes"]],
    ["Men's Casual Loafers", ["Men", "Shoes"]],
    ["Men's Leather Boots", ["Men", "Boots"]],
    ["Men's Sports Shoes", ["Men", "Shoes"]],
    ["Men's Flip Flops", ["Men", "Sandals"]],
    ["Men's White Casual Sneakers", ["Men", "Shoes"]],
    ["Men's Chelsea Boots", ["Men", "Boots"]],
    ["Women's White Sneakers", ["Women", "Shoes"]],
    ["Women's High Heels", ["Women", "Heels"]],
    ["Women's Flat Sandals", ["Women", "Flats"]],
    ["Women's Ballet Flats", ["Women", "Flats"]],
    ["Women's Wedge Sandals", ["Women", "Heels"]],
    ["Women's Ankle Boots", ["Women", "Shoes"]],
    ["Women's Running Shoes", ["Women", "Shoes"]]
]);

async function main() {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 12000 });
    const products = await Product.find({ category: "Footwear" }).select("name subcategory type").lean();
    const operations = [];
    for (const product of products) {
        if (product.subcategory || product.type) {
            console.log("Already assigned or needs review:", product.name);
            continue;
        }
        const assignment = assignments.get(product.name);
        if (!assignment) {
            console.log("Needs manual assignment:", product.name);
            continue;
        }
        const [subcategory, type] = assignment;
        if (!Product.footwearTypes[subcategory]?.includes(type)) throw new Error("Invalid assignment");
        console.log(product.name, "->", subcategory, "/", type);
        operations.push({ updateOne: {
            filter: { _id: product._id, category: "Footwear", subcategory: { $in: [null, ""] }, type: { $in: [null, ""] } },
            update: { $set: { subcategory, type } }
        } });
    }
    if (process.argv.includes("--apply") && operations.length) {
        const result = await Product.bulkWrite(operations);
        console.log("Updated:", result.modifiedCount);
    } else {
        console.log("No writes performed. Use --apply to assign reviewed records.");
    }
}

main().catch(() => { console.error("Footwear migration failed."); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
