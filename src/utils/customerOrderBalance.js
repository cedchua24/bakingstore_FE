export const calculateCustomerOrderBalance = (summary = {}, currentOrderTotal = 0) => {
    const orderTotal = Math.max(0, Number(currentOrderTotal || 0));

    if (orderTotal === 0) {
        return summary.balance === null
            ? 0
            : Math.max(0, Number(summary.balance || 0));
    }

    const appliedToOrder = Math.max(0, Number(
        summary.order_payment ?? summary.total_payment ?? 0
    ));

    return Math.max(0, orderTotal - appliedToOrder);
};
