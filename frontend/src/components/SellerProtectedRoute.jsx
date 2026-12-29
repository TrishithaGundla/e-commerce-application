import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function SellerProtectedRoute({ children }) {
    const { user } = useContext(AuthContext);
    if (!user) return <Navigate to="/seller/login" replace />;
    if (user.role !== "seller") return <Navigate to="/seller/login" replace />;
    return children;
}
