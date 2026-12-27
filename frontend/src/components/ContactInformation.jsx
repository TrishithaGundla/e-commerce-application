
import React, { useState } from "react";

export default function ContactInformation({ profile, onSave }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState({});

    const start = () => {
        setDraft({
            phone: profile.phone || "",
            alternatePhone: profile.alternatePhone || ""
        });

        setEditing(true);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const saved = await onSave(draft);

        if (saved) {
            setEditing(false);
        }
    };

    return (
        <section className="sp-card">
            <div className="sp-heading">
                <div>
                    <h2>Contact information</h2>
                    <p>Keep your contact details up to date.</p>
                </div>

                {!editing && (
                    <button
                        className="sp-secondary"
                        onClick={start}
                    >
                        Edit
                    </button>
                )}
            </div>

            {editing ? (
                <form onSubmit={handleSubmit}>
                    {[
                        ["phone", "Mobile number"],
                        ["alternatePhone", "Alternate number (optional)"]
                    ].map(([key, label]) => (
                        <label key={key}>
                            {label}

                            <input
                                type="tel"
                                pattern="[+0-9 ()-]{7,25}"
                                title="Enter 7–25 phone characters"
                                value={draft[key]}
                                onChange={e =>
                                    setDraft({
                                        ...draft,
                                        [key]: e.target.value
                                    })
                                }
                            />
                        </label>
                    ))}

                    <div className="sp-actions">
                        <button
                            className="sp-primary"
                            type="submit"
                        >
                            Save
                        </button>

                        <button
                            type="button"
                            className="sp-secondary"
                            onClick={() => setEditing(false)}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            ) : (
                <dl className="sp-details">
                    <div>
                        <dt>Email</dt>
                        <dd>{profile.email || "—"}</dd>
                    </div>

                    <div>
                        <dt>Mobile</dt>
                        <dd>{profile.phone || "—"}</dd>
                    </div>

                    <div>
                        <dt>Alternate</dt>
                        <dd>{profile.alternatePhone || "—"}</dd>
                    </div>
                </dl>
            )}
        </section>
    );
}
