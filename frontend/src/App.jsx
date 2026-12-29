import React from "react";
import { Routes, Route } from "react-router-dom";

import Home from "./components/Home";
import Login from "./components/Login";
import Signin from "./components/Signin";
import Cart from "./components/Cart";
import Wishlist from "./components/Wishlist";
import Profile from "./components/Profile";
import ProductDetails from "./components/ProductDetails";
import RecoveryPage from "./components/RecoveryPage";
import Checkout from "./components/Checkout";
import OrderConfirmation from "./components/OrderConfirmation";
import OrderHistory from "./components/OrderHistory";
import OrderTracking from "./components/OrderTracking";
import SellerRegistration from "./components/SellerRegistration";
import SellerLogin from "./components/SellerLogin";
import SellerDashboard from "./components/SellerDashboard";
import SellerProtectedRoute from "./components/SellerProtectedRoute";
import AdminLogin from "./components/AdminLogin";
import AdminDashboard from "./components/AdminDashboard";
import AdminProtectedRoute from "./components/AdminProtectedRoute";

function App() {
    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signin />} />

            <Route path="/forgot-password" element={<RecoveryPage />} />
            <Route path="/reset-password" element={<RecoveryPage reset />} />

            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/profile" element={<Profile />} />
            <Route
                path="/order-confirmation/:id"
                element={<OrderConfirmation />}
            />

            <Route path="/orders" element={<OrderHistory />} />
            <Route path="/track-order/:id" element={<OrderTracking />} />
            <Route path="/seller/register" element={<SellerRegistration />} />
            <Route path="/seller/login" element={<SellerLogin />} />
            <Route
                path="/seller/dashboard"
                element={
                    <SellerProtectedRoute>
                        <SellerDashboard />
                    </SellerProtectedRoute>
                }
            />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
                path="/admin/dashboard"
                element={
                    <AdminProtectedRoute>
                        <AdminDashboard />
                    </AdminProtectedRoute>
                }
            />
            </Routes>
    );
}

export default App;
