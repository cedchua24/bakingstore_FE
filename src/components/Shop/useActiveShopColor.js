import appConfig from "../../config/appConfig";
import { normalizeShopColor } from "./shopBranding";

const branchColors = {
    "bakingstore-branch-1": "#800080",
    "bakingstore-branch-2": "#005A9C",
};

const useActiveShopColor = () => normalizeShopColor(
    appConfig.shopColor,
    branchColors[appConfig.accountingSource] || "#35221c"
);

export default useActiveShopColor;
