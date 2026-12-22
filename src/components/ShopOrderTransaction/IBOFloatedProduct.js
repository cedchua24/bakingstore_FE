import React from "react";
import ProductService from "../Product/ProductService.service";
import PendingProduct from "./PendingProduct";

const IBOFloatedProduct = () => (
    <PendingProduct
        fetchPendingProducts={(filters) => ProductService.fetchPendingPickupProduct(filters)}
        detailRoute="/shopOrderTransaction/viewIBOFloatedProduct"
        eyebrow="Inter Branch Order"
        title="Floated Products"
        subtitle="IBO products pending pickup"
        reportTitle="IBO Floated Product"
    />
);

export default IBOFloatedProduct;
