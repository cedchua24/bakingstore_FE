const runtimeConfig = typeof window !== "undefined" ? (window.__APP_CONFIG__ || {}) : {};

const configuredValue = (runtimeKey, environmentKey, fallback = "") => {
    const runtimeValue = runtimeConfig[runtimeKey];
    if (runtimeValue !== undefined && runtimeValue !== null && String(runtimeValue).trim() !== "") {
        return String(runtimeValue).trim();
    }

    const environmentValue = process.env[environmentKey];
    if (environmentValue !== undefined && environmentValue !== null && String(environmentValue).trim() !== "") {
        return String(environmentValue).trim();
    }

    return fallback;
};

const withoutTrailingSlash = (value) => String(value || "").replace(/\/+$/, "");

const appConfig = Object.freeze({
    operationsApiUrl: withoutTrailingSlash(configuredValue(
        "OPERATIONS_API_URL",
        "REACT_APP_OPERATIONS_API_URL",
        "http://localhost:8000"
    )),
    accountingApiUrl: withoutTrailingSlash(configuredValue(
        "ACCOUNTING_API_URL",
        "REACT_APP_ACCOUNTING_API_URL",
        "http://127.0.0.1:8081/api"
    )),
    accountingSource: configuredValue(
        "ACCOUNTING_SOURCE",
        "REACT_APP_ACCOUNTING_SOURCE"
    ),
    accountingExternalBranchId: configuredValue(
        "ACCOUNTING_EXTERNAL_BRANCH_ID",
        "REACT_APP_ACCOUNTING_EXTERNAL_BRANCH_ID"
    ),
    accountingMasterSource: configuredValue(
        "ACCOUNTING_MASTER_SOURCE",
        "REACT_APP_ACCOUNTING_MASTER_SOURCE",
        "bakingstore"
    ),
    shopColor: configuredValue("SHOP_COLOR", "REACT_APP_SHOP_COLOR"),
    branchDisplayName: configuredValue(
        "BRANCH_DISPLAY_NAME",
        "REACT_APP_BRANCH_DISPLAY_NAME",
        "MDR Accounting"
    ),
});

export default appConfig;
