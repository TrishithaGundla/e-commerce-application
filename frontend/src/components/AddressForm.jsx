import React, { useState } from "react";

const fields = [["fullName", "Full name"], ["mobile", "Mobile number"], ["house", "House / flat number"], ["street", "Street / area"], ["landmark", "Landmark (optional)"], ["city", "City"], ["state", "State"], ["postalCode", "Postal code"], ["country", "Country"]];

export default function AddressForm({ address, onSave, onCancel, saving = false }) {
    const [draft, setDraft] = useState(address || { type: "Home" });
    const [error, setError] = useState("");
    const submit = e => {
        e.preventDefault();
        const digits = (draft.mobile || "").replace(/[^0-9]/g, "");
        if (!/^[+0-9 ()-]+$/.test(draft.mobile || "") || digits.length < 7 || digits.length > 15) {
            setError("Enter a mobile number containing 7 to 15 digits.");
            return;
        }
        const postal = (draft.postalCode || "").trim();
        const india = (draft.country || "").trim().toLowerCase() === "india";
        if (india ? !/^[0-9]{6}$/.test(postal) : !/^[a-zA-Z0-9][a-zA-Z0-9 -]{1,10}[a-zA-Z0-9]$/.test(postal)) {
            setError(india ? "Enter a six-digit Indian postal code." : "Enter a valid postal code.");
            return;
        }
        setError("");
        onSave(draft);
    };
    return <form onSubmit={submit}>
        <div className="sp-form-grid">{fields.map(([key, label]) =>
            <label key={key}>{label}<input required={key !== "landmark"} type={key === "mobile" ? "tel" : "text"} value={draft[key] || ""} onChange={e => setDraft({ ...draft, [key]: e.target.value })} /></label>)}
            <label>Address type<select value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value })}>{["Home", "Work", "Other"].map(type => <option key={type}>{type}</option>)}</select></label>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="sp-actions"><button className="sp-primary" disabled={saving}>{saving ? "Saving…" : "Save address"}</button><button type="button" className="sp-secondary" disabled={saving} onClick={onCancel}>Cancel</button></div>
    </form>;
}
