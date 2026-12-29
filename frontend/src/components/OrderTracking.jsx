import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check } from "lucide-react";
import API from "../services/api";
import "./orderTracking.css";

const stages = ["Placed", "Confirmed", "Packed", "Shipped", "Out for Delivery", "Delivered"];
const money = value => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR"
}).format(Number(value) || 0);
const dateTime = value => {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("en-IN");
};

export default function OrderTracking() {
    const { id } = useParams();
    const [result, setResult] = useState(null);
    const [retry, setRetry] = useState(0);
    const requestKey = JSON.stringify([id, retry]);

    useEffect(() => {
        const controller = new AbortController();
        API.get("/orders/my-orders", { signal: controller.signal }).then(response => {
            if (controller.signal.aborted) return;
            const order = (response.data.orders || []).find(item => String(item._id) === id);
            setResult(order ? { key: requestKey, order } : { key: requestKey, error: "Order not found." });
        }).catch(() => {
            if (!controller.signal.aborted) setResult({ key: requestKey, error: "Unable to load order tracking." });
        });
        return () => controller.abort();
    }, [id, requestKey]);

    const { order, error } = result?.key === requestKey ? result : {};
    const loading = result?.key !== requestKey;
    const current = stages.indexOf(order?.orderStatus);
    const history = Array.isArray(order?.statusHistory) ? order.statusHistory : [];
    const address = order?.shippingAddress;

    return <main className="tracking-page">
        <div className="tracking-wrap">
            <Link to="/orders">← My Orders</Link>
            <h1>Track Order</h1>
            <button onClick={() => setRetry(value => value + 1)} disabled={loading}>Refresh tracking</button>
            {loading && <p role="status">Loading tracking details…</p>}
            {error && <div className="tracking-panel" role="alert">
                <p>{error}</p><button onClick={() => setRetry(value => value + 1)}>Try again</button>
            </div>}
            {order && <>
                <section className="tracking-panel">
                    <div className="tracking-heading"><div>
                        <h2>Order {order._id}</h2>
                        <p>Placed on {dateTime(order.createdAt) || "Date unavailable"}</p>
                    </div><span className={"tracking-badge" + (order.orderStatus === "Cancelled" ? " cancelled" : "")}>
                        {order.orderStatus || "Status unavailable"}
                    </span></div>
                    {order.orderStatus === "Cancelled" ? <p className="tracking-cancelled">This order was cancelled.</p>
                        : current >= 0 && <ol className="tracking-timeline">
                            {stages.map((stage, index) => {
                                const entry = history.find(item => item.status === stage);
                                const timestamp = dateTime(entry?.changedAt || entry?.updatedAt || entry?.date);
                                return <li key={stage} className={index === current ? "current" : index < current ? "complete" : "upcoming"}
                                    aria-current={index === current ? "step" : undefined}>
                                    <span className="tracking-dot">{index <= current ? <Check size={16} /> : index + 1}</span>
                                    <div><strong>{stage}</strong>
                                        {index <= current && timestamp && <small>{timestamp}</small>}
                                        {index === current && <small>Current stage</small>}
                                    </div>
                                </li>;
                            })}
                        </ol>}
                </section>
                <section className="tracking-panel">
                    <h2>Order items</h2>
                    {(order.items || []).map((item, index) => <div className="tracking-item" key={String(item.product || index)}>
                        {item.image && <img src={item.image} alt={item.name || "Product"} />}
                        <div><strong>{item.name}</strong><p>Quantity: {item.quantity} · {money(item.price)} each</p></div>
                    </div>)}
                    <p className="tracking-total">Total: {money(order.totalAmount)}</p>
                </section>
                <section className="tracking-panel">
                    <h2>Delivery and payment</h2>
                    {address && <address>
                        {address.fullName && <strong>{address.fullName}<br /></strong>}
                        {[address.house, address.street, address.landmark, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(", ")}
                        {address.mobile && <p>Mobile: {address.mobile}</p>}
                    </address>}
                    <p>Payment method: {order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod}</p>
                    <p>Payment status: {order.paymentStatus}</p>
                </section>
            </>}
        </div>
    </main>;
}
