import React, { useMemo, useState } from "react";
import "./sellerDashboard.css";

const stockStatus = stock => stock <= 0 ? "Out of Stock" : stock < 5 ? "Low Stock" : "In Stock";

export default function InventoryManagement({ products, onUpdateStock, loading = false, error = "" }) {
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");
    const [drafts, setDrafts] = useState({});
    const [busy, setBusy] = useState("");
    const [message, setMessage] = useState("");
    const visible = useMemo(() => (products || []).filter(product =>
        product.name.toLowerCase().includes(search.toLowerCase())
        && (filter === "All" || stockStatus(product.stock) === filter)
    ), [products, search, filter]);

    const save = async product => {
        const id = product._id;
        const stock = Number(drafts[id]);
        if (drafts[id] === "" || !Number.isInteger(stock) || stock < 0) {
            setMessage("Stock must be a nonnegative whole number.");
            return;
        }
        setBusy(id);
        setMessage("");
        try {
            await onUpdateStock(id, stock);
            setDrafts(old => {
                const next = { ...old };
                delete next[id];
                return next;
            });
            setMessage("Stock updated.");
        } catch (failure) {
            setMessage(failure.message || "Could not update stock.");
        } finally { setBusy(""); }
    };

    return <section className="seller-report">
        <h1>Inventory Management</h1>
        <div className="seller-filters">
            <label>Search products<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
            <label>Stock status<select value={filter} onChange={event => setFilter(event.target.value)}>
                {["All", "In Stock", "Low Stock", "Out of Stock"].map(value => <option key={value}>{value}</option>)}
            </select></label>
        </div>
        {message && <p role="status">{message}</p>}
        {loading ? <p role="status">Loading inventory…</p> : error ? <p role="alert">{error}</p>
            : !Array.isArray(products) ? <p>Inventory is unavailable.</p>
            : !visible.length ? <p>No matching products.</p>
            : <div className="seller-report-panel seller-table-scroll"><table>
                <thead><tr><th>Product</th><th>Status</th><th>Stock</th><th>Action</th></tr></thead>
                <tbody>{visible.map(product => <tr key={product._id}>
                    <td>{product.name}</td><td>{stockStatus(product.stock)}</td>
                    <td><input aria-label={`Stock for ${product.name}`} type="number" min="0" step="1"
                        value={drafts[product._id] ?? product.stock}
                        onChange={event => setDrafts(old => ({ ...old, [product._id]: event.target.value }))} /></td>
                    <td><button disabled={!onUpdateStock || Boolean(busy) || drafts[product._id] === undefined}
                        onClick={() => save(product)}>{busy === product._id ? "Saving…" : "Save"}</button></td>
                </tr>)}</tbody>
            </table></div>}
    </section>;
}
