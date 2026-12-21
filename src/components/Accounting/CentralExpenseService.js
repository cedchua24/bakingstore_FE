import { v4 as uuidv4 } from "uuid";
import accountingApi, {
    ACCOUNTING_MASTER_SOURCE,
    ACCOUNTING_SOURCE,
    ensureAccountingSession,
    fetchAllAccountingPages,
} from "./accountingApi";

const source = ACCOUNTING_SOURCE;
const masterSource = ACCOUNTING_MASTER_SOURCE;

const CentralExpenseService = {
    source,

    newIdempotencyKey() {
        return uuidv4();
    },

    async paymentMethods() {
        const token = await ensureAccountingSession();
        if (!token) {
            throw new Error("Sign in to the branch system before loading Central Accounting payment methods.");
        }

        const methods = await fetchAllAccountingPages("/payment-methods", { active: 1 });
        return methods.filter((method) => method.is_active && method.type !== "other");
    },

    async accounts() {
        const token = await ensureAccountingSession();
        if (!token) {
            throw new Error("Sign in to the branch system before loading Central Accounting accounts.");
        }

        return fetchAllAccountingPages("/financial-accounts", {
            application: "expense_payment",
            payments: 1,
            active: 1,
        });
    },

    async record(payload) {
        const response = await accountingApi.post("/integrations/expenses", {
            ...payload,
            source,
            master_source: masterSource,
            idempotency_key: payload.record_payment
                ? (payload.idempotency_key || this.newIdempotencyKey())
                : undefined,
        });
        return response.data;
    },

    async summaries(externalExpenseIds) {
        const uniqueIds = [...new Set(externalExpenseIds.map(Number).filter((id) => id > 0))];
        if (uniqueIds.length === 0) return {};

        const chunks = [];
        for (let index = 0; index < uniqueIds.length; index += 500) {
            chunks.push(uniqueIds.slice(index, index + 500));
        }
        const responses = await Promise.all(chunks.map((ids) => accountingApi.post(
            "/integrations/expenses/summaries",
            { source, external_expense_ids: ids }
        )));

        return Object.assign({}, ...responses.map((response) => response.data?.data || {}));
    },

    async summary(externalExpenseId) {
        const summaries = await this.summaries([externalExpenseId]);
        return summaries[String(externalExpenseId)] || null;
    },

    async cancel(externalExpenseId, reason) {
        const response = await accountingApi.post('/integrations/expenses/cancel', {
            source,
            external_expense_id: externalExpenseId,
            reason,
        });
        return response.data;
    },
};

export default CentralExpenseService;
