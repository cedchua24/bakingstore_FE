import { useEffect, useState } from "react";
import appConfig from "../../config/appConfig";
import ShopService from "./ShopService";
import { normalizeShopColor } from "./shopBranding";
import {
    ACTIVE_SHOP_COLOR_KEY,
    DEFAULT_SHOP_COLOR,
    fetchLocalEnvironmentColor,
} from "./databaseEnvironment";

const branchColors = {
    "bakingstore-branch-1": "#245c7c",
    "bakingstore-branch-2": "#24307c",
};

const useActiveShopColor = () => {
    const [shopColor, setShopColor] = useState(
        () => normalizeShopColor(
            localStorage.getItem(ACTIVE_SHOP_COLOR_KEY),
            branchColors[appConfig.accountingSource] || DEFAULT_SHOP_COLOR
        )
    );

    useEffect(() => {
        let active = true;
        const loadColor = async () => {
            try {
                const environmentColor = await fetchLocalEnvironmentColor();
                if (environmentColor) {
                    if (active) setShopColor(environmentColor);
                    return;
                }
            } catch (error) {
                console.error("Unable to load the database environment.", error);
            }

            try {
                const response = await ShopService.fetchShopActive();
                const payload = response.data?.data || response.data;
                const activeShop = Array.isArray(payload) ? payload[0] : payload;
                const color = normalizeShopColor(activeShop?.color);

                if (active && color) {
                    localStorage.setItem(ACTIVE_SHOP_COLOR_KEY, color);
                    setShopColor(color);
                }
            } catch (error) {
                console.error("Unable to load the active shop color.", error);
            }
        };

        loadColor();
        return () => { active = false; };
    }, []);

    return shopColor;
};

export default useActiveShopColor;
