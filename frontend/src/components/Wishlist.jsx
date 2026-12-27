
import React, { useState } from "react";
import { useWishlist } from "../context/WishlistContext";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { ShoppingCart, Trash2, Heart } from "lucide-react";
import "./wishlist.css";

function Wishlist() {

    const navigate = useNavigate();
    const { addToCart } = useCart();

    const { wishlist, removeFromWishlist } = useWishlist();
    const [notice, setNotice] = useState("");
    const handleAddToCart = product => setNotice(addToCart(product) ? "Added to cart." : "Available stock limit reached.");

    return (

        <div className="wishlist-page">

            {/* HEADER */}

            <header className="wishlist-header">

                <h1 onClick={() => navigate("/")}>
                    ShopEase
                </h1>

                <h2>
                    <Heart size={24} />
                    My Wishlist ({wishlist.length})
                </h2>

                <button onClick={() => navigate("/")}>
                    Continue Shopping
                </button>

            </header>

            {/* WISHLIST PRODUCTS */}

            <div className="wishlist-container">
                {notice && <p role="status">{notice}</p>}

                {wishlist.length === 0 ? (

                    <div className="empty-wishlist">

                        <Heart size={65} color="#aaa" />

                        <h2>Your Wishlist is Empty!</h2>

                        <p>
                            Save your favourite products here.
                        </p>

                        <button onClick={() => navigate("/")}>
                            Explore Products
                        </button>

                    </div>

                ) : (

                    <div className="wishlist-grid">

                        {wishlist.map(product => (

                            <div
                                className="wishlist-card"
                                key={product._id}
                            >

                                <img
                                    src={product.image}
                                    alt={product.name}
                                />

                                <div className="wishlist-details">

                                    <h3>{product.name}</h3>

                                    <p>{product.description}</p>

                                    <h3 className="wishlist-price">
                                        ₹{product.price}
                                    </h3>

                                    <div className="wishlist-actions">

                                        <button
                                            className="add-cart-wishlist"
                                            onClick={() =>
                                                handleAddToCart(product)
                                            }
                                        >
                                            <ShoppingCart size={17} />
                                            Add to Cart
                                        </button>

                                        <button
                                            className="remove-wishlist"
                                            onClick={() =>
                                                removeFromWishlist(product._id)
                                            }
                                        >
                                            <Trash2 size={17} />
                                            Remove
                                        </button>

                                    </div>

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </div>

    );
}

export default Wishlist;
