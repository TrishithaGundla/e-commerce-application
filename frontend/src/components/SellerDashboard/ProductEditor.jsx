import React, { useState } from "react";
import "./sellerDashboard.css";

const emptyProduct = { name: "", description: "", category: "", subcategory: "", type: "", price: "", stock: "", image: "" };
const footwear = { Men: ["Shoes", "Running Shoes", "Boots", "Sandals"], Women: ["Shoes", "Heels", "Flats"] };

// A controlled submission boundary lets the dashboard provide its save operation.
export default function ProductEditor({ product, onSave, onCancel, onUploadImage, saving = false }) {
    const [draft, setDraft] = useState(() => ({ ...emptyProduct, ...product }));
    const [error, setError] = useState("");
    const [uploading, setUploading] = useState(false);
    const setField = (field, value) => setDraft(previous => ({ ...previous, [field]: value }));
    const submit = async event => {
        event.preventDefault();
        setError("");
        const price = Number(draft.price);
        const stock = Number(draft.stock);
        if (!draft.name.trim() || !draft.category.trim() || !draft.image.trim()
            || draft.price === "" || !Number.isFinite(price) || price < 0
            || draft.stock === "" || !Number.isInteger(stock) || stock < 0) {
            setError("Enter a name, category, image, valid price and whole-number stock.");
            return;
        }
        if (draft.category === "Fashion" && !["Men", "Women", "Kids", "Accessories"].includes(draft.subcategory)
            || draft.category === "Footwear" && !footwear[draft.subcategory]?.includes(draft.type)) {
            setError("Select a valid subcategory and footwear type where applicable.");
            return;
        }
        try {
            await onSave({ ...draft, name: draft.name.trim(), category: draft.category.trim(), price, stock,
                subcategory: ["Fashion", "Footwear"].includes(draft.category) ? draft.subcategory : undefined,
                type: draft.category === "Footwear" ? draft.type : undefined });
        } catch (failure) {
            setError(failure.message || "Could not save the product.");
        }
    };
    const uploadImage = async event => {
        const file = event.target.files?.[0];
        if (!file || !onUploadImage) return;
        setError("");
        setUploading(true);
        try {
            const image = await onUploadImage(file);
            setField("image", image);
        } catch (failure) {
            setError(failure.message || "Could not upload the image.");
        } finally {
            setUploading(false);
        }
    };
    return <form className="seller-editor" onSubmit={submit}>
        <h2>{product ? "Edit product" : "Add product"}</h2>
        {error && <p role="alert">{error}</p>}
        <label>Product name<input required value={draft.name} onChange={event => setField("name", event.target.value)} /></label>
        <label>Description<textarea value={draft.description} onChange={event => setField("description", event.target.value)} /></label>
        <label>Category<input required value={draft.category} onChange={event => setDraft(old => ({
            ...old, category: event.target.value, subcategory: "", type: ""
        }))} /></label>
        {["Fashion", "Footwear"].includes(draft.category) && <label>Subcategory
            <select required value={draft.subcategory} onChange={event => setDraft(old => ({
                ...old, subcategory: event.target.value, type: ""
            }))}><option value="">Select</option>
                {(draft.category === "Fashion" ? ["Men", "Women", "Kids", "Accessories"] : ["Men", "Women"])
                    .map(value => <option key={value}>{value}</option>)}
            </select>
        </label>}
        {draft.category === "Footwear" && <label>Footwear type
            <select required value={draft.type} onChange={event => setField("type", event.target.value)}>
                <option value="">Select</option>
                {(footwear[draft.subcategory] || []).map(value => <option key={value}>{value}</option>)}
            </select>
        </label>}
        <label>Price (INR)<input required type="number" min="0" step="0.01" value={draft.price} onChange={event => setField("price", event.target.value)} /></label>
        <label>Stock<input required type="number" min="0" step="1" value={draft.stock} onChange={event => setField("stock", event.target.value)} /></label>
        <label>Product image<input type="file" accept="image/*" onChange={uploadImage} disabled={uploading} /></label>
        <label>Image URL<input required value={draft.image} onChange={event => setField("image", event.target.value)} /></label>
        {uploading && <p role="status">Uploading image…</p>}
        <div className="seller-filters">
            <button type="submit" disabled={saving || uploading || !onSave}>{saving ? "Saving…" : "Save product"}</button>
            {onCancel && <button type="button" disabled={saving} onClick={onCancel}>Cancel</button>}
        </div>
    </form>;
}
