import axios from "axios";

class InventoryService {
    getPaymentValueReport() {
        return axios.get("/api/inventory/payment-value-report");
    }

    getSummary(params = {}) {
        return axios.get("/api/inventory/summary", { params });
    }

    getBalances(params = {}) {
        return axios.get("/api/inventory/balances", { params });
    }

    getMovements(params = {}) {
        return axios.get("/api/inventory/movements", { params });
    }

    getCounts(params = {}) {
        return axios.get("/api/inventory/counts", { params });
    }

    createCount(data) {
        return axios.post("/api/inventory/counts", data);
    }

    getCount(id) {
        return axios.get(`/api/inventory/counts/${id}`);
    }

    updateCountItem(sessionId, itemId, data) {
        return axios.put(`/api/inventory/counts/${sessionId}/items/${itemId}`, data);
    }

    completeCount(id, data) {
        return axios.post(`/api/inventory/counts/${id}/complete`, data);
    }

    cancelCount(id) {
        return axios.post(`/api/inventory/counts/${id}/cancel`);
    }
}

export default new InventoryService();
