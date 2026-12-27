import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import "./orderHistory.css";

const money = value =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(Number(value) || 0);

export default function OrderHistory() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        API.get("/orders/my-orders")
            .then(response => {
                setOrders(response.data.orders || []);
            })
            .catch(err => {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your orders."
                );
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return <main className="orders-page">Loading your orders...</main>;
    }

    if (error) {
        return <main className="orders-page">{error}</main>;
    }

    return (
        <main className="orders-page">
            <h1>My Orders</h1>

            {orders.length === 0 ? (
                <div className="no-orders">
                    <h2>No orders yet</h2>
                    <p>Your placed orders will appear here.</p>
                    <Link to="/">Start shopping</Link>
                </div>
            ) : (
                orders.map(order => (
                    <article className="order-card" key={order._id}>
                        <div className="order-header">
                            <div>
                                <strong>Order ID: {order._id}</strong>
                                <p>
                                    {new Date(order.createdAt).toLocaleDateString(
                                        "en-IN"
                                    )}
                                </p>
                            </div>

                            <span className="order-status">
                                {order.orderStatus}
                            </span>
                        </div>

                        {order.items.map((item, index) => (
                            <div
                                className="order-product"
                                key={item.product || index}
                            >
                                <img src={item.image} alt={item.name} />

                                <div>
                                    <strong>{item.name}</strong>
                                    <p>Quantity: {item.quantity}</p>
                                    <p>{money(item.price)} each</p>
                                </div>
                            </div>
                        ))}

                        <div className="order-footer">
                            <div>
                                <p>
                                    Payment: {order.paymentMethod}
                                </p>
                                <p>
                                    Payment status: {order.paymentStatus}
                                </p>
                            </div>

                            <strong>
                                Total: {money(order.totalAmount)}
                            </strong>
                            <Link className="orders-track" to={`/track-order/${order._id}`}>Track Order</Link>
                        </div>
                    </article>
                ))
            )}

            <Link className="orders-back" to="/">
                Continue shopping
            </Link>
        </main>
    );
}
