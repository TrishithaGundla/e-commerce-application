import React, { useMemo, useState } from "react";
import { buildSalesReport } from "./salesReport";
import "./sellerDashboard.css";

const money = value => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2
}).format(value);
const localDate = date => [
    date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
].join("-");

function presetRange(days) {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - days + 1);
    return { start: localDate(start), end: localDate(end) };
}

function RevenueBars({ entries }) {
    const max = Math.max(0, ...entries.map(entry => entry.revenue));
    if (!entries.length) return <p>No delivered sales in this period.</p>;
    return <ul className="seller-bars">{entries.map(entry => <li key={entry.month}>
        <span>{entry.month}</span>
        <div className="seller-bar-track" aria-hidden="true">
            <div style={{ width: (max ? entry.revenue / max * 100 : 0) + "%" }} />
        </div>
        <strong>{money(entry.revenue)}</strong>
    </li>)}</ul>;
}

// Render with seller-scoped fulfillment records supplied by the dashboard data layer.
export default function SalesAnalytics({ orders, loading = false, error = "" }) {
    const [preset, setPreset] = useState("30");
    const [range, setRange] = useState(() => presetRange(30));
    const report = useMemo(() => buildSalesReport(orders || [], range), [orders, range]);
    const changePreset = event => {
        const value = event.target.value;
        setPreset(value);
        if (value !== "custom") setRange(presetRange(Number(value)));
    };

    return <section className="seller-report">
        <h1>Sales Analytics</h1>
        <p>Revenue reflects delivered items in the selected period.</p>
        <div className="seller-filters">
            <label>Period <select value={preset} onChange={changePreset}>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 3 months</option>
                <option value="180">Last 6 months</option>
                <option value="custom">Custom range</option>
            </select></label>
            {preset === "custom" && <>
                <label>From <input type="date" value={range.start} max={range.end}
                    onChange={event => setRange(old => ({ ...old, start: event.target.value }))} /></label>
                <label>To <input type="date" value={range.end} min={range.start}
                    onChange={event => setRange(old => ({ ...old, end: event.target.value }))} /></label>
            </>}
        </div>
        {loading ? <p role="status">Loading sales…</p> : error ? <p role="alert">{error}</p> : <>
            <div className="seller-metrics">
                {[["Delivered revenue", money(report.revenue)], ["Units delivered", report.units],
                    ["Orders", report.orderCount], ["Average delivered order", money(report.averageOrderValue)]]
                    .map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}
            </div>
            <section className="seller-report-panel"><h2>Monthly revenue</h2><RevenueBars entries={report.months} /></section>
            <section className="seller-report-panel"><h2>Best-selling products</h2>
                {report.products.length ? <div className="seller-table-scroll"><table>
                    <thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
                    <tbody>{report.products.map(product => <tr key={product.id}>
                        <td>{product.name}</td><td>{product.units}</td><td>{money(product.revenue)}</td>
                    </tr>)}</tbody>
                </table></div> : <p>No delivered products in this period.</p>}
            </section>
            <section className="seller-report-panel"><h2>Sales by category</h2>
                {report.categories.length ? <ul>{report.categories.map(category =>
                    <li key={category.name}>{category.name} · {money(category.revenue)}</li>)}</ul>
                    : <p>No category sales in this period.</p>}
            </section>
            <section className="seller-report-panel"><h2>Order status summary</h2>
                {report.statuses.length ? <ul>{report.statuses.map(status =>
                    <li key={status.status}>{status.status} · {status.count}</li>)}</ul>
                    : <p>No orders in this period.</p>}
            </section>
        </>}
    </section>;
}
