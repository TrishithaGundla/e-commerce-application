// Input must contain only the seller's fulfillment items for each order.
export function buildSalesReport(orders, { start, end } = {}) {
    const products = new Map();
    const categories = new Map();
    const months = new Map();
    const statuses = new Map();
    let revenue = 0;
    let units = 0;
    let deliveredOrders = 0;
    let orderCount = 0;
    const from = start ? new Date(start + "T00:00:00").getTime() : -Infinity;
    const until = end ? new Date(end + "T23:59:59.999").getTime() : Infinity;

    for (const order of orders) {
        const date = new Date(order.createdAt);
        const time = date.getTime();
        if (!Number.isFinite(time) || time < from || time > until) continue;
        orderCount++;
        const status = order.orderStatus || "Unknown";
        statuses.set(status, (statuses.get(status) || 0) + 1);
        if (status !== "Delivered") continue;
        deliveredOrders++;
        const month = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
        let monthlyRevenue = 0;
        for (const item of order.items || []) {
            const quantity = Number(item.quantity);
            const price = Number(item.price);
            if (!Number.isFinite(quantity) || !Number.isFinite(price) || quantity <= 0 || price < 0) continue;
            const amount = price * quantity;
            const id = String(item.product?._id || item.product || item.name);
            const product = products.get(id) || { id, name: item.name, units: 0, revenue: 0 };
            product.units += quantity;
            product.revenue += amount;
            products.set(id, product);
            const category = item.category || "Uncategorized";
            categories.set(category, (categories.get(category) || 0) + amount);
            revenue += amount;
            monthlyRevenue += amount;
            units += quantity;
        }
        months.set(month, (months.get(month) || 0) + monthlyRevenue);
    }
    return {
        revenue, units, orderCount, deliveredOrders,
        averageOrderValue: deliveredOrders ? revenue / deliveredOrders : 0,
        products: [...products.values()].sort((a, b) => b.units - a.units),
        categories: [...categories].map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue),
        months: [...months].sort(([a], [b]) => a.localeCompare(b)).map(([month, revenue]) => ({ month, revenue })),
        statuses: [...statuses].map(([status, count]) => ({ status, count }))
    };
}
