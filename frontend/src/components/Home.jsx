import React from "react";
import './home.css';
import heroImg from '../assets/heroImg.png';
import { useNavigate } from "react-router-dom";
import {
    Menu,
    Search,
    User,
    Heart,
    ShoppingCart    
} from "lucide-react";

function Home(){
    const navigate = useNavigate();
    return(
        <div className="home">
            <div className="navbar">
                <h1 id="brand">ShopEase</h1>
                <div className="search">
                    <Menu size={22} className="menu-icon" />
                    <input type="text" placeholder="Search for products"></input>
                    <Search size={22} className="search-icon" />
                </div>
                <div className="icons">
                    <div className="account icon">
                        <User size={22} />
                        <h6>Account</h6>
                    </div>
                    <div className="wishlist icon">
                        <Heart size={22} />
                        <h6>Wishlist</h6>
                    </div>
                    <div className="cart icon">
                        <ShoppingCart size={22} />
                        <h6>Cart</h6>
                    </div>
                </div>
                <button className="login-btn" onClick={() => navigate("/login")}>Login</button>
            </div>
            <div className="categories">
                <button className="browse-btn">Browse Categories</button>
                <div className="options">
                    <p>Home</p>
                    <p>Shop</p>
                    <p>Deals</p>
                    <p>New Arrivals</p>
                    <p>Best Sellers</p>
                </div>
            </div>
            <div className="hero-section">
                <div className="category-bar">
                    <div>
                        <p>Electronics</p>
                    </div>
                    <div>
                        <p>Fashion</p>
                    </div>
                    <div>
                        <p>Home & Living</p>
                    </div>
                    <div>
                        <p>Beauty & Personal Care</p>
                    </div>
                    <div>
                        <p>Health & Wellbeing</p>
                    </div>
                    <div>
                        <p>Toys & Games</p>
                    </div>
                    <div>
                        <p>Sports</p>
                    </div>
                </div>
                <div className="hero-image">
                    <img src={heroImg}></img>
                </div>
            </div>
        </div>
        
    );
}

export default Home;