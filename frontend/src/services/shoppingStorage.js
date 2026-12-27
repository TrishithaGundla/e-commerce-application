export function readItems(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key) || "[]");
        if (!Array.isArray(value)) return [];
        const seen = new Set();
        return value.filter(item => {
            if (!item || typeof item._id !== "string" || seen.has(item._id)) return false;
            seen.add(item._id);
            return true;
        });
    } catch {
        return [];
    }
}

export function writeItems(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // The in-memory list remains available if storage is unavailable.
    }
}
