import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function PasswordField({ id, label, value, onChange, autoComplete }) {
    const [visible, setVisible] = useState(false);
    return <label className="ae-label" htmlFor={id}>{label}
        <span className="ae-password">
            <input id={id} type={visible ? "text" : "password"} value={value} onChange={onChange} autoComplete={autoComplete} required />
            <button type="button" className="ae-eye" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button>
        </span>
    </label>;
}
