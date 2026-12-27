import React, { useState } from "react";
import AddressForm from "./AddressForm";

export default function AddressManagement({ addresses, onChange }) {
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const save = async draft => {
        let updatedAddresses;

        if (editing === "new") {
            updatedAddresses = [
                ...addresses,
                {
                    ...draft,
                    id: crypto.randomUUID(),
                    isDefault: addresses.length === 0
                }
            ];
        } else {
            updatedAddresses = addresses.map(a =>
                a.id === editing ? { ...a, ...draft } : a
            );
        }

        const saved = await onChange(updatedAddresses);

        if (saved) {
            setEditing(null);
        }
    };
    const remove = async () => {
        let remaining = addresses.filter(a => a.id !== deleting);

        if (remaining.length && !remaining.some(a => a.isDefault)) {
            remaining[0] = { ...remaining[0], isDefault: true };
        }

        const saved = await onChange(remaining);

        if (saved) {
            setDeleting(null);
        }
    };
    return <section className="sp-card">
        <div className="sp-heading"><div><h2>Manage addresses</h2><p>Manage your delivery addresses.</p></div>
            {!editing && <button className="sp-primary" onClick={() => setEditing("new")}>Add address</button>}</div>
        {editing ? <AddressForm key={editing} address={addresses.find(a => a.id === editing)} onSave={save} onCancel={() => setEditing(null)} /> :
            <div className="sp-addresses">{addresses.length === 0 && <p>No saved addresses yet.</p>}{addresses.map(a =>
                <article className="sp-address" key={a.id}><div className="sp-heading"><strong>{a.type}</strong>{a.isDefault && <span className="sp-badge">Default</span>}</div>
                    <p><strong>{a.fullName}</strong><br />{a.house}, {a.street}<br />{a.landmark && <>{a.landmark}<br /></>}{a.city}, {a.state} {a.postalCode}<br />{a.country}<br />{a.mobile}</p>
                    <div className="sp-actions"><button className="sp-secondary" onClick={() => setEditing(a.id)}>Edit</button><button className="sp-secondary" onClick={() => setDeleting(a.id)}>Delete</button>
                        {!a.isDefault && <button className="sp-secondary" onClick={async () => {
                            await onChange(
                                addresses.map(item => ({
                                    ...item,
                                    isDefault: item.id === a.id
                                }))
                            );
                        }}>Set default</button>}</div>
                </article>)}</div>}
        {deleting && <dialog open className="sp-dialog" aria-label="Confirm address deletion"><h3>Delete this address?</h3><p>This removes the address from your list.</p><div className="sp-actions"><button className="sp-primary" onClick={remove}>Delete</button><button className="sp-secondary" onClick={() => setDeleting(null)}>Cancel</button></div></dialog>}
    </section>;
}
