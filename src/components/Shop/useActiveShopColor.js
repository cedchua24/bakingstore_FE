import appConfig from "../../config/appConfig";
import { normalizeShopColor } from "./shopBranding";

const branchColors = {
    "bakingstore-branch-1": "#800080",
    "bakingstore-branch-2": "#005A9C",
};

export const shopColor = normalizeShopColor(
    appConfig.shopColor,
    branchColors[appConfig.accountingSource] || "#35221c"
);

const useActiveShopColor = () => shopColor;
export default useActiveShopColor;
