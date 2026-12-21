import axios from "axios";
import appConfig from "../../config/appConfig";

export const ACCOUNTING_TOKEN_KEY = "accounting_auth_token";
export const ACCOUNTING_BRANCH_CONTEXT_KEY = "accounting_branch_context";
const BAKINGSTORE_TOKEN_KEY = "auth_token";
const ACCOUNTING_API_URL = appConfig.accountingApiUrl;
export const ACCOUNTING_SOURCE = appConfig.accountingSource;
export const ACCOUNTING_EXTERNAL_BRANCH_ID = appConfig.accountingExternalBranchId;
export const ACCOUNTING_MASTER_SOURCE = appConfig.accountingMasterSource;
let accountingSessionRequest = null;

export const assertAccountingIntegrationConfig = () => {
    if (!ACCOUNTING_SOURCE || !/^\d+$/.test(String(ACCOUNTING_EXTERNAL_BRANCH_ID || "")) || Number(ACCOUNTING_EXTERNAL_BRANCH_ID) < 1) {
        throw new Error(
            "Accounting integration is not configured. Set ACCOUNTING_SOURCE and a positive "
            + "ACCOUNTING_EXTERNAL_BRANCH_ID that match an active shop_branch_integrations row."
        );
    }
};

const accountingApi = axios.create({
    baseURL: ACCOUNTING_API_URL,
    headers: { Accept: "application/json", "Content-Type": "application/json" },
});

accountingApi.interceptors.request.use((config) => {
    assertAccountingIntegrationConfig();
    const token = localStorage.getItem(ACCOUNTING_TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    config.headers["X-Accounting-Source"] = ACCOUNTING_SOURCE;
    config.headers["X-External-Branch-Id"] = ACCOUNTING_EXTERNAL_BRANCH_ID;
    return config;
});

accountingApi.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem(ACCOUNTING_TOKEN_KEY);
            localStorage.removeItem(ACCOUNTING_BRANCH_CONTEXT_KEY);
            window.dispatchEvent(new Event("accounting-session-expired"));
        }
        return Promise.reject(error);
    }
);

export const verifyAccountingBranch = async () => {
    try {
        const response = await accountingApi.get("/integrations/shop-branch");
        const context = response.data;
        if (!context?.accepted || !context?.accounting_branch?.id) {
            throw new Error("Central Accounting did not accept this shop branch.");
        }

        localStorage.setItem(ACCOUNTING_BRANCH_CONTEXT_KEY, JSON.stringify(context));
        window.dispatchEvent(new CustomEvent("accounting-branch-verified", { detail: context }));
        return context;
    } catch (error) {
        localStorage.removeItem(ACCOUNTING_BRANCH_CONTEXT_KEY);
        throw error;
    }
};

export const ensureAccountingSession = async () => {
    const currentToken = localStorage.getItem(ACCOUNTING_TOKEN_KEY);
    if (currentToken) {
        try {
            await verifyAccountingBranch();
            return currentToken;
        } catch (error) {
            localStorage.removeItem(ACCOUNTING_TOKEN_KEY);
            localStorage.removeItem(ACCOUNTING_BRANCH_CONTEXT_KEY);
        }
    }

    const bakingStoreToken = localStorage.getItem(BAKINGSTORE_TOKEN_KEY);
    if (!bakingStoreToken) return null;

    if (!accountingSessionRequest) {
        accountingSessionRequest = accountingApi
            .post("/integrations/bakingstore/session", {}, {
                headers: { Authorization: `Bearer ${bakingStoreToken}` },
            })
            .then(async (response) => {
                const token = response.data?.token;
                if (!token) throw new Error("Central Accounting did not return an access token.");
                localStorage.setItem(ACCOUNTING_TOKEN_KEY, token);
                await verifyAccountingBranch();
                window.dispatchEvent(new Event("accounting-session-connected"));
                return token;
            })
            .catch((error) => {
                localStorage.removeItem(ACCOUNTING_TOKEN_KEY);
                localStorage.removeItem(ACCOUNTING_BRANCH_CONTEXT_KEY);
                throw error;
            })
            .finally(() => {
                accountingSessionRequest = null;
            });
    }

    return accountingSessionRequest;
};

export const fetchAllAccountingPages = async (path, params = {}) => {
    let page = 1;
    let records = [];
    do {
        const response = await accountingApi.get(path, { params: { ...params, page } });
        const payload = response.data;
        if (!Array.isArray(payload?.data)) return Array.isArray(payload) ? payload : [];
        records = records.concat(payload.data);
        if (page >= payload.last_page) break;
        page += 1;
    } while (true);
    return records;
};

export default accountingApi;
