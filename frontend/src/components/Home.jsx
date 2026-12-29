import React, { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, UserRound, Heart, ShoppingCart, ShoppingBag, RefreshCw, ShieldCheck, ArrowRight, ChevronDown, Grid3X3, House, Tag, Star, Trophy } from "lucide-react";
import API from "../services/api";
import { AuthContext } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import ProductCard from "./ProductCard";
import heroArt from "../assets/store-hero-art.png";
import "./home.css";

import fashionPhoto from "../assets/categories/fashion.jpg";
import electronicsPhoto from "../assets/categories/electronics.jpg";
import homelivingPhoto from "../assets/categories/home-living.jpg";
import beautyPhoto from "../assets/categories/beauty.jpg";
import healthPhoto from "../assets/categories/health.jpg";
import sportsPhoto from "../assets/categories/sports.jpg";
import toysPhoto from "../assets/categories/toys.jpg";
import footwearPhoto from "../assets/categories/footwear.jpg";
import menPhoto from "../assets/fashion/men.jpg";
import womenPhoto from "../assets/fashion/women.jpg";
import kidsPhoto from "../assets/fashion/kids.jpg";
import accessoriesPhoto from "../assets/fashion/accessories.jpg";
import footwearMenPhoto from "../assets/footwear/men.jpg";
import footwearWomenPhoto from "../assets/footwear/women.jpg";
import footwearShoesPhoto from "../assets/footwear/shoes.jpg";
import runningPhoto from "../assets/footwear/running.jpg";
import bootsPhoto from "../assets/footwear/boots.jpg";
import sandalsPhoto from "../assets/footwear/sandals.jpg";
import heelsPhoto from "../assets/footwear/heels.jpg";
import flatsPhoto from "../assets/footwear/flats.jpg";

const footwearGroups = [
    ["Men", footwearMenPhoto],
    ["Women", footwearWomenPhoto]
];
const footwearTypes = {
    Men: [["Shoes", footwearMenPhoto], ["Running Shoes", runningPhoto], ["Boots", bootsPhoto], ["Sandals", sandalsPhoto]],
    Women: [["Shoes", footwearShoesPhoto], ["Heels", heelsPhoto], ["Flats", flatsPhoto]]
};

const fashionGroups = [
    ["Men", menPhoto],
    ["Women", womenPhoto],
    ["Kids", kidsPhoto],
    ["Accessories", accessoriesPhoto]
];

const categoryInfo = [
    ["Fashion", "\u{1f457}", "pink", fashionPhoto],
    ["Electronics", "\u{1f4bb}", "blue", electronicsPhoto],
    ["Home and Living", "\u{1f6cb}", "mint", homelivingPhoto],
    ["Beauty & Personal Care", "\u{1f484}", "peach", beautyPhoto],
    ["Health and Well Being", "\u{1f3cb}", "lavender", healthPhoto],
    ["Sports", "\u{26bd}", "aqua", sportsPhoto],
    ["Toys & Games", "\u{1f9f8}", "sand", toysPhoto],
    ["Footwear", "\u{1f45f}", "periwinkle", footwearPhoto],
];
const slides = [
    ["Discover. Shop. Enjoy.", "Find the best products at best prices.", "Fast delivery. Easy returns."],
    ["Explore every category.", "Browse products for your everyday needs.", "Find your next favorite."],
    ["Your shopping space.", "Discover products and save your favorites.", "Shop at your own pace."]
];

export default function Home() {
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const { cart } = useCart();
    const { wishlist } = useWishlist();
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [subcategory, setSubcategory] = useState("");
    const [footwearType, setFootwearType] = useState("");
    const [sort, setSort] = useState("");
    const [range, setRange] = useState({ minPrice: "", maxPrice: "" });
    const [filters, setFilters] = useState(range);
    const [page, setPage] = useState(1);
    const [data, setData] = useState({ products: [], categories: [], pages: 1, total: 0 });
    const [resultKey, setResultKey] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [retry, setRetry] = useState(0);
    const [showProducts, setShowProducts] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [slide, setSlide] = useState(0);
    const navRef = useRef(null);
    useEffect(() => {
        const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300);
        return () => clearTimeout(timer);
    }, [search]);
    const requestKey = JSON.stringify([query, category, subcategory, footwearType, sort, filters, page, retry]);
    const loading = resultKey !== requestKey;
    useEffect(() => {
        const controller = new AbortController();
        API.get("/products/browse", { params: { search: query, category, subcategory, type: footwearType, sort, ...filters, page, limit: 12 }, signal: controller.signal })
            .then(response => { setData(response.data); setError(""); setResultKey(requestKey); })
            .catch(err => { if (!controller.signal.aborted) { setError(err.response?.data?.message || "Could not load products."); setResultKey(requestKey); } });
        return () => controller.abort();
    }, [query, category, subcategory, footwearType, sort, filters, page, retry, requestKey]);
    const chooseCategory = value => {
        setCategory(value); setSubcategory(""); setFootwearType(""); setShowProducts(true); setPage(1); setMenuOpen(false); setNotice("");
        if (value === "Fashion" || value === "Footwear") { setSearch(""); setQuery(""); }
    };
    const chooseFashionGroup = value => {
        setCategory("Fashion"); setSubcategory(value); setFootwearType(""); setShowProducts(true);
        setPage(1); setMenuOpen(false); setNotice("");
    };
    const chooseFootwearGroup = value => {
        setCategory("Footwear"); setSubcategory(value); setFootwearType(""); setShowProducts(true);
        setSearch(""); setQuery(""); setPage(1); setMenuOpen(false); setNotice("");
    };
    const chooseFootwearType = value => {
        setFootwearType(value); setPage(1); setNotice("");
    };
    const back = () => {
        setCategory(""); setSubcategory(""); setFootwearType(""); setSearch(""); setQuery(""); setShowProducts(false);
        setMenuOpen(false); setNotice(""); setSort(""); setRange({ minPrice: "", maxPrice: "" }); setFilters({ minPrice: "", maxPrice: "" }); setPage(1); setNotice("");
    };
    const categories = [...new Set([...categoryInfo.map(([name]) => name), ...data.categories])];
    const infoFor = name => categoryInfo.find(([label]) => label === name) || [name, "???", "blue"];
    const openBrowse = message => {
        chooseCategory("");
        if (message) setNotice(message);
    };
    const footwearBreadcrumb = <nav className="shop-breadcrumb" aria-label="Breadcrumb">
        <button onClick={back}>Home</button><span>/</span>
        <button onClick={() => chooseCategory("Footwear")} aria-current={!subcategory ? "page" : undefined}>Footwear</button>
        {subcategory && <><span>/</span><button onClick={() => chooseFootwearGroup(subcategory)}
            aria-current={!footwearType ? "page" : undefined}>{subcategory}</button></>}
        {footwearType && <><span>/</span><span aria-current="page">{footwearType}</span></>}
    </nav>;
    return <div className="home">
        <div className="shop-benefits">
            <div className="benefit-list">
                <span><Tag size={20} /> Free Shipping on Orders Above ₹999</span>
                <span><RefreshCw size={20} /> Easy Returns</span>
                <span><ShieldCheck size={20} /> Secure Payments</span>
            </div>
            <button onClick={() => navigate("/profile")}>Track Your Order <ArrowRight size={15} /></button>
        </div>
        <header className="shop-navbar">
            <button className="shop-brand" onClick={back}><span className="brand-mark"><ShoppingBag size={29} /></span><span>Shop<b>Ease</b></span></button>
            <label className="shop-search">
                <Search size={23} />
                <input aria-label="Search products" placeholder="Search for products..." value={search} onChange={e => { setSearch(e.target.value); setShowProducts(true); }} />
            </label>
            <div className="shop-actions">
                <button onClick={() => navigate("/profile")}><UserRound size={27} /><span>{user ? user.firstName : "Account"} <ChevronDown size={14} /></span></button>
                <button onClick={() => navigate("/wishlist")}><Heart size={28} /><span>Wishlist ({wishlist.length})</span></button>
                <button onClick={() => navigate("/cart")}><ShoppingCart size={28} /><span>Cart ({cart.reduce((sum, item) => sum + item.quantity, 0)})</span></button>
                <button onClick={() => navigate("/orders")}>
                    <ShoppingBag size={27} />
                    <span>My Orders</span>
                </button>
                {!user && <button className="shop-login" onClick={() => navigate("/login")}>Login</button>}
                <button onClick={() => navigate("/seller/register")}>
                    Become a Seller
                </button>
            </div>
        </header>
        <nav ref={navRef} className="shop-nav" aria-label="Shop navigation">
            <div className="browse-wrap">
                <button className="shop-browse" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Grid3X3 size={21} /> Browse Categories <ChevronDown size={17} /></button>
                {menuOpen && <div className="category-menu">
                    <button onClick={() => openBrowse("")}>All products</button>
                    {categories.map(item => <button key={item} onClick={() => chooseCategory(item)}>{infoFor(item)[1]} {item}</button>)}
                </div>}
            </div>
            <div className="shop-nav-links">
                <button className={!showProducts ? "current" : ""} onClick={back}><House size={23} /> Home</button>
                <button onClick={() => openBrowse("")}><ShoppingBag size={23} /> Shop</button>
                <button onClick={() => openBrowse("Discount information is not available yet.")}><Tag size={23} /> Deals</button>
                <button onClick={() => { setSort(""); openBrowse(""); }}><Star size={24} /> New Arrivals</button>
                <button onClick={() => openBrowse("Best seller information is not available yet.")}><Trophy size={23} /> Best Sellers</button>
            </div>
        </nav>
        {category === "Footwear" && !footwearType && !query ? <main className="shop-home-content fashion-view">
            {footwearBreadcrumb}
            <div className="category-section-title"><h1>{subcategory ? "Footwear / " + subcategory : "Footwear"}</h1><span /></div>
            <p className="fashion-intro">{subcategory ? "Choose a footwear type." : "Explore footwear for Men and Women."}</p>
            {subcategory && <div className="fashion-switcher" aria-label="Footwear subcategories">
                {footwearGroups.map(([name]) => <button key={name} aria-pressed={subcategory === name}
                    onClick={() => chooseFootwearGroup(name)}>{name}</button>)}
            </div>}
            <div className="shop-category-cards">{(subcategory ? footwearTypes[subcategory] : footwearGroups).map(([name, photo]) =>
                <button key={name} className="shop-category-card" onClick={() => subcategory ? chooseFootwearType(name) : chooseFootwearGroup(name)}>
                    <span className="category-photo"><img src={photo} alt="" /></span><strong>{name}</strong>
                </button>
            )}</div>
        </main> : category === "Fashion" && !subcategory && !query ? <main className="shop-home-content fashion-view">
            <nav className="shop-breadcrumb" aria-label="Breadcrumb">
                <button onClick={back}>Home</button><span>/</span><span aria-current="page">Fashion</span>
            </nav>
            <div className="category-section-title"><h1>Fashion</h1><span /></div>
            <p className="fashion-intro">Explore Fashion by subcategory.</p>
            <div className="shop-category-cards">{fashionGroups.map(([name, photo]) =>
                <button key={name} className="shop-category-card" onClick={() => chooseFashionGroup(name)}>
                    <span className="category-photo"><img src={photo} alt="" /></span><strong>{name}</strong>
                </button>
            )}</div>
        </main> : showProducts || query || category ? <div className="productsSection">
            {category === "Footwear" && footwearBreadcrumb}
            {category === "Fashion" && <nav className="shop-breadcrumb" aria-label="Breadcrumb">
                <button onClick={back}>Home</button><span>/</span>
                <button onClick={() => chooseCategory("Fashion")}>Fashion</button>
                {subcategory && <><span>/</span><span aria-current="page">{subcategory}</span></>}
            </nav>}
            {category === "Fashion" && subcategory && <div className="fashion-switcher" aria-label="Fashion subcategories">
                {fashionGroups.map(([name]) => <button key={name} aria-pressed={subcategory === name}
                    onClick={() => chooseFashionGroup(name)}>{name}</button>)}
            </div>}
            {category === "Footwear" && <div className="fashion-switcher" aria-label="Footwear subcategories">
                {footwearGroups.map(([name]) => <button key={name} aria-pressed={subcategory === name}
                    onClick={() => chooseFootwearGroup(name)}>{name}</button>)}
                {subcategory && footwearTypes[subcategory].map(([name]) => <button key={name} aria-pressed={footwearType === name}
                    onClick={() => chooseFootwearType(name)}>{name}</button>)}
            </div>}
            <button className="back-btn" onClick={category === "Footwear" ? () => footwearType ? chooseFootwearGroup(subcategory) : chooseCategory("Footwear") : subcategory ? () => chooseCategory("Fashion") : back}>
                {category === "Footwear" ? "Back to " + (footwearType ? subcategory : "Footwear") : subcategory ? "Back to Fashion" : "Back to Categories"}
            </button>
            <h2>{category === "Footwear" ? ["Footwear", subcategory, footwearType].filter(Boolean).join(" / ")
                : subcategory ? "Fashion / " + subcategory : category || (query ? "Search Results" : "All Products")}</h2>
            <p>{data.total} Products</p>
            <form className="home-product-filters" onSubmit={e => { e.preventDefault(); setFilters({ ...range }); setPage(1); }}>
                <label>Sort <select value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}>
                    <option value="">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
                </select></label>
                <label>Min price <input type="number" min="0" value={range.minPrice} onChange={e => setRange({ ...range, minPrice: e.target.value })} /></label>
                <label>Max price <input type="number" min={range.minPrice || 0} value={range.maxPrice} onChange={e => setRange({ ...range, maxPrice: e.target.value })} /></label>
                <button className="back-btn">Apply</button>
            </form>
            {notice && <p role="status">{notice} <button onClick={() => setNotice("")}>Dismiss</button></p>}
            {loading ? <p role="status">Loading products…</p> : error ? <p role="alert">{error} <button onClick={() => setRetry(retry + 1)}>Retry</button></p> :
                !data.products.length ? <p>No products found.</p> :
                <div className="productGrid">{data.products.map(product => <ProductCard key={product._id} product={product} onNotice={setNotice} />)}</div>}
            {!loading && !error && data.pages > 1 && <div className="home-product-filters">
                <button className="back-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {page} of {data.pages}</span>
                <button className="back-btn" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>}
        </div> : <main className="shop-home-content">
            <section className="shop-hero">
                <div className="shop-hero-copy">
                    <p className="hero-eyebrow">WELCOME TO SHOPEASE <span /></p>
                    <h1>{slides[slide][0]}</h1>
                    <p className="hero-description">{slides[slide][1]}<br />{slides[slide][2]}</p>
                    <button className="shop-cta" onClick={() => openBrowse("")}>Shop Now <ArrowRight size={20} /></button>
                </div>
                <div className="shop-hero-art"><img src={heroArt} alt="Headphones, smartwatch and phone" /></div>
                <div className="hero-dots" aria-label="Banner slides">
                    {slides.map((_, index) => <button key={index} aria-label={`Show banner ${index + 1}`} aria-pressed={slide === index} onClick={() => setSlide(index)} />)}
                </div>
            </section>
            <section className="shop-category-tiles" aria-label="Browse categories">
                {categories.map(item => <button key={item} className={`category-tile ${infoFor(item)[2]}`} onClick={() => chooseCategory(item)}>
                    <span className="tile-emoji" aria-hidden="true">{infoFor(item)[1]}</span><span>{item}</span>
                </button>)}
            </section>
            <section className="shop-category-section">
                <div className="category-section-title"><h2>Shop by Category</h2><span />
                    <button onClick={() => { setMenuOpen(true); navRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>View All Categories <ArrowRight size={16} /></button>
                </div>
                <div className="shop-category-cards">{categoryInfo.map(([item, , color, photo]) =>
                    <button key={item} className={"shop-category-card " + color} onClick={() => chooseCategory(item)}>
                        <span className="category-photo"><img src={photo} alt="" loading="lazy" decoding="async" /></span>
                        <strong>{item}</strong>
                    </button>
                )}</div>
            </section>
        </main>}
    </div>;
}
