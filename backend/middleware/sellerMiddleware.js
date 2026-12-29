const sellerMiddleware = (req, res, next) => {
    if (!req.user || req.user.role !== "seller") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Seller account required."
        });
    }

    next();
};

module.exports = sellerMiddleware;