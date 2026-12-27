import React from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

export default function ProductCard({ product, onNotice }) {
    const { addToCart } = useCart();
    const { addToWishlist } = useWishlist();
    const rating = product.averageRating ?? product.rating;
    return <article className="productCard">
        <Link to={`/products/${product._id}`}><img src={product.image} alt={product.name} loading="lazy" /></Link>
        <h3>{product.name}</h3><p>{product.description}</p>
        {Number.isFinite(rating) && rating >= 0 && rating <= 5 &&
            <p className="product-rating"><Star size={15} fill="currentColor" /> {rating.toFixed(1)} / 5</p>}
        <h4>₹{Number(product.price).toLocaleString("en-IN")}</h4>
        <p>{product.stock > 0 ? `Stock: ${product.stock}` : "Out of stock"}</p>
        <div className="product-buttons">
            <button className="cart-btn" disabled={!product.stock} onClick={() => onNotice(addToCart(product) ? "Added to cart." : "Available stock limit reached.")}><ShoppingCart size={18} /> Add to Cart</button>
            <button className="wishlist-btn" onClick={() => onNotice(addToWishlist(product) ? "Added to wishlist." : "Already in wishlist.")}><Heart size={18} /> Wishlist</button>
        </div>
        <Link className="details-link" to={`/products/${product._id}`}>View details</Link>
    </article>;
}
