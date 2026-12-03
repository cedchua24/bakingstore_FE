import React from "react";
import ShopOrderTransactionService from "./ShopOrderTransactionService";
import ViewPendingProduct from "./ViewPendingProduct";

const ViewFloatedOrders = () => (
    <ViewPendingProduct
        fetchPendingTransactions={(productId, filters) =>
            ShopOrderTransactionService.fetchCombinedPendingPickupProductOrderTransactionV2(productId, filters)
        }
        eyebrow="Floated orders report"
        title="Customer & IBO Transactions"
        description="Review customer and inter-branch orders awaiting pickup."
        tableTitle="Floated Orders"
        showOrderType
        partyTypeHeader="Customer Type"
        partyHeader="Customer / Branch"
    />
);

export default ViewFloatedOrders;
