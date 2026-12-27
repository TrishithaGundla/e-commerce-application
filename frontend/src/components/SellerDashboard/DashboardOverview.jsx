import React from "react";
import { buildSalesReport } from "./salesReport";
import "./sellerDashboard.css";

const money = value => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR"
}).format(value);

// Products and orders are provided by the seller dashboard data layer.
export default function DashboardOverview({ products, orders, loading = false, error = "" }) {
    if (loading) return <p role="status">Loading dashboard…</p>;
    if (error) return <p role="alert">{error}</p>;
    if (!Array.isArray(products) || !Array.isArray(orders)) return <p>Dashboard data is unavailable.</p>;
    const report = buildSalesReport(orders);
    const lowStock = products.filter(product => Number(product.stock) < 5).length;
    const pending = orders.filter(order => !["Delivered", "Cancelled"].includes(order.orderStatus)).length;
    const recent = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

    return <section className="seller-report">
        <h1>Dashboard Overview</h1>
        <div className="seller-metrics">
            {[["Total products", products.length], ["Total orders", report.orderCount],
                ["Pending orders", pending], ["Completed orders", report.deliveredOrders],
                ["Delivered sales", money(report.revenue)], ["Low stock products", lowStock]]
                .map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}
        </div>
        <section className="seller-report-panel">
            <h2>Recent orders</h2>
            {recent.length ? <div className="seller-table-scroll"><table>
                <thead><tr><th>Order</th><th>Date</th><th>Status</th></tr></thead>
                <tbody>{recent.map(order => <tr key={order._id}>
                    <td>{order._id}</td><td>{new Date(order.createdAt).toLocaleDateString("en-IN")}</td>
                    <td>{order.orderStatus}</td>
                </tr>)}</tbody>
            </table></div> : <p>No orders yet.</p>}
        </section>
        <section className="seller-report-panel">
            <h2>Best-selling products</h2>
            {report.products.length ? <ol>{report.products.slice(0, 5).map(product =>
                <li key={product.id}>{product.name} · {product.units} units</li>)}</ol> : <p>No delivered sales yet.</p>}
        </section>
    </section>;
}
