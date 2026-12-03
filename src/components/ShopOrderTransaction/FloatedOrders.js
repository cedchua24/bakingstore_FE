import React from "react";
import ProductService from "../Product/ProductService.service";
import PendingProduct from "./PendingProduct";

const FloatedOrders = () => (
    <PendingProduct
        fetchPendingProducts={(filters) => ProductService.fetchCombinedPendingPickupProduct(filters)}
        detailRoute="/reports/viewFloatedOrders"
        eyebrow="Stock report"
        title="Floated Orders"
        subtitle="Customer and IBO products pending pickup"
        reportTitle="Customer & IBO Floated Products"
    />
);

export default FloatedOrders;
