import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import API from "../services/api";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import "./storefront.css";

export default function ProductDetails() {
    const { id } = useParams();
    const { addToCart } = useCart();
    const { addToWishlist } = useWishlist();
    const [product, setProduct] = useState(null);
    const [loadedId, setLoadedId] = useState("");
    const loading = loadedId !== id;
    const [error, setError] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [notice, setNotice] = useState("");
    useEffect(() => {
        const controller = new AbortController();

        API.get(`/products/${encodeURIComponent(id)}`, { signal: controller.signal })
            .then(response => { setProduct(response.data); setError(""); setLoadedId(id); setQuantity(1); setNotice(""); })
            .catch(err => { if (!controller.signal.aborted) { setError(err.response?.status === 404 ? "Product not found." : "Could not load this product."); setLoadedId(id); } });
        return () => controller.abort();
    }, [id]);
    return <main className="sf-shell">
        <Link to="/">← Back to shop</Link>
        {loading ? <p role="status">Loading product…</p> : error ? <p role="alert">{error}</p> : product && <article className="sf-detail">
            <img src={product.image} alt={product.name} />
            <div><p>{product.category}</p><h1>{product.name}</h1><p>{product.description}</p>
                <h2>₹{Number(product.price).toLocaleString("en-IN")}</h2>
                <p>{product.stock > 0 ? `${product.stock} available` : "Out of stock"}</p>
                <label>Quantity <select value={quantity} onChange={e => setQuantity(Number(e.target.value))} disabled={!product.stock}>
                    {Array.from({ length: Math.max(1, Math.min(100, Math.floor(product.stock || 0))) }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
                </select></label>
                <div className="sf-actions">
                    <button disabled={!product.stock} onClick={() => setNotice(addToCart(product, quantity) ? "Added to cart." : "Available stock limit reached.")}>Add to cart</button>
                    <button onClick={() => setNotice(addToWishlist(product) ? "Added to wishlist." : "Already in wishlist.")}>Add to wishlist</button>
                </div>
                {notice && <p role="status">{notice}</p>}
            </div>
        </article>}
    </main>;
}
