import React from "react";
import ViewPendingProduct from "./ViewPendingProduct";
import ShopOrderTransactionService from "./ShopOrderTransactionService";

const ViewIBOFloatedProduct = () => (
    <ViewPendingProduct
        fetchPendingTransactions={(productId, filters) =>
            ShopOrderTransactionService.fetctPendingPickupProductOrderTransactionV2(productId, filters)
        }
        eyebrow="IBO floated product report"
        title="Inter Branch Order Transactions"
        description="Review inter-branch orders awaiting pickup."
        tableTitle="Inter Branch Orders"
        partyTypeHeader="Order Type"
        partyHeader="Requestor / Branch"
    />
);

export default ViewIBOFloatedProduct;
