import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, RotateCcw, Trash2, Heart } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import "./cart.css";

export default function Cart() {
    const navigate = useNavigate();
    const { cart, updateQuantity, removeFromCart, toggleSelection } = useCart();
    const { addToWishlist } = useWishlist();
    const [notice, setNotice] = useState("");
    const selected = cart.filter(item => item.selected);
    const total = selected.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    return <div className="cart-page">
        <header className="cart-header">
            <h1 onClick={() => navigate("/")}>ShopEase</h1>
            <div className="checkout-steps">Bag -------- Address -------- Payment</div>
            <div className="secure"><ShieldCheck color="green" />100% Secure</div>
        </header>
        <div className="cart-container">
            {notice && <p role="status">{notice}</p>}
            {!cart.length ? <div className="empty-cart"><h2>Your Cart is Empty!</h2><p>Add some products to continue shopping.</p>
                <button onClick={() => navigate("/")}>Continue Shopping</button></div> : <>
                <div className="cart-items">{cart.map(item => <div className="cart-item" key={item._id}>
                    <div className="product-image">
                        <input aria-label={`Select ${item.name}`} type="checkbox" checked={!!item.selected} onChange={() => toggleSelection(item._id)} />
                        <img src={item.image} alt={item.name} />
                    </div>
                    <div className="product-details">
                        <h3>{item.name}</h3><p>{item.description}</p>
                        <div className="quantity-section"><label>Qty: <select value={item.quantity} onChange={e => updateQuantity(item._id, e.target.value)}>
                            {Array.from({ length: Math.max(1, Math.min(1000, Math.floor(Number(item.stock) || 0))) }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
                        </select></label></div>
                        <h3 className="price">₹{(Number(item.price) * item.quantity).toLocaleString("en-IN")}</h3>
                        <p className="return-info"><RotateCcw size={17} />7 days return available</p>
                        <div className="cart-actions">
                            <button className="remove-btn" onClick={() => removeFromCart(item._id)}><Trash2 size={16} /> Remove</button>
                            <button className="wishlist-cart-btn" onClick={() => setNotice(addToWishlist(item) ? "Added to wishlist." : "Already in wishlist.")}><Heart size={16} /> Add to Wishlist</button>
                        </div>
                    </div>
                </div>)}</div>
                <div className="selected-count">{selected.length} Items selected for order</div>
                <div className="cart-total"><h3>Total: ₹{total.toLocaleString("en-IN")}</h3>
                    <button disabled={!selected.length} onClick={() => navigate("/checkout")}>Proceed to Checkout</button>
                </div>
            </>}
        </div>
    </div>;
}
