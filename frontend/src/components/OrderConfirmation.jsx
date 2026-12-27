import React from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import "./orderConfirmation.css";

const money = value =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(Number(value) || 0);

export default function OrderConfirmation() {
    const { id } = useParams();
    const { state } = useLocation();

    const order = state?.order;

    if (!order) {
        return (
            <main className="confirmation-page">
                <div className="confirmation-card">
                    <h2>Order details unavailable</h2>
                    <p>Your order may have been placed successfully.</p>
                    <Link to="/orders">View order history</Link>
                </div>
            </main>
        );
    }

    return (
        <main className="confirmation-page">
            <div className="confirmation-card">
                <CheckCircle size={65} color="#16a34a" />

                <h1>Order placed successfully!</h1>
                <p>Thank you for shopping with ShopEase.</p>

                <div className="confirmation-details">
                    <p>
                        <strong>Order ID:</strong> {order._id || id}
                    </p>
                    <p>
                        <strong>Payment:</strong> Cash on Delivery
                    </p>
                    <p>
                        <strong>Payment status:</strong>{" "}
                        {order.paymentStatus || "Pending"}
                    </p>
                    <p>
                        <strong>Order status:</strong>{" "}
                        {order.orderStatus || "Placed"}
                    </p>
                    <p>
                        <strong>Total:</strong>{" "}
                        {money(order.totalAmount)}
                    </p>
                </div>

                <h3>Ordered items</h3>

                {order.items?.map((item, index) => (
                    <div className="confirmation-item" key={item.product || index}>
                        <img src={item.image} alt={item.name} />
                        <div>
                            <strong>{item.name}</strong>
                            <p>Quantity: {item.quantity}</p>
                            <p>{money(item.price * item.quantity)}</p>
                        </div>
                    </div>
                ))}

                <div className="confirmation-buttons">
                    <Link to="/orders">View my orders</Link>
                    <Link to="/">Continue shopping</Link>
                </div>
            </div>
        </main>
    );
}