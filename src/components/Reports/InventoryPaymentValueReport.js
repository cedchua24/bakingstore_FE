import React, { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import InventoryService from '../Inventory/InventoryService';
import CentralPurchaseOrderPaymentService from '../Accounting/CentralPurchaseOrderPaymentService';
import { ensureAccountingSession } from '../Accounting/accountingApi';
import './ReportPurchaseOrderList.css';

const statuses = {
    pending: 'Pending',
    partially_paid: 'Partially paid',
    payment_recorded: 'Payment recorded',
    completed: 'Completed',
    unverified: 'Unverified',
};

const money = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const formatAmount = (amount) => amount.toFixed(2) === '-0.00' ? money.format(0) : money.format(amount);

export default function InventoryPaymentValueReport() {
    const [report, setReport] = useState(null);
    const [filter, setFilter] = useState('');
    const [appliedFilter, setAppliedFilter] = useState('');
    const [refreshVersion, setRefreshVersion] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [warning, setWarning] = useState('');

    useEffect(() => {
        let current = true;
        const load = async () => {
            setLoading(true);
            setError('');
            setWarning('');
            try {
                const { data } = await InventoryService.getPaymentValueReport();
                const orders = data.purchase_orders;
                let summaries = {};
                let canVerify = true;
                if (orders.length > 0) {
                    try {
                        if (!await ensureAccountingSession()) throw new Error('Accounting session is unavailable.');
                        summaries = await CentralPurchaseOrderPaymentService.summaries(orders.map(order => order.id));
                    } catch {
                        canVerify = false;
                        if (current) setWarning('Accounting payment statuses could not be loaded. The outstanding supplier balance is unavailable.');
                    }
                }

                const totals = Object.fromEntries(Object.keys(statuses).map(status => [
                    status, { count: 0, orderValue: 0, balance: 0 },
                ]));
                for (const order of orders) {
                    const summary = summaries[order.id];
                    const orderValue = Number(order.order_total);
                    let status = 'unverified';
                    let balance = 0;
                    if (summary?.settled_payment != null) {
                        balance = Math.max(0, orderValue - Number(summary.settled_payment));
                        status = balance < 0.005 ? 'completed' : summary.settlement_status;
                        if (status === 'completed' && balance >= 0.005) status = 'partially_paid';
                    } else if (canVerify && !summary && !Number(order.has_legacy_payment) && !Number(order.payment_status)) {
                        status = 'pending';
                        balance = orderValue;
                    }
                    const bucket = Object.hasOwn(totals, status) ? status : 'unverified';
                    totals[bucket].count++;
                    totals[bucket].orderValue += orderValue;
                    totals[bucket].balance += balance;
                }
                if (current) setReport({ total: Number(data.total_inventory_value), totals, canVerify });
            } catch (requestError) {
                if (current) {
                    setReport(null);
                    setError(requestError.response?.data?.message || 'Unable to load inventory values.');
                }
            } finally {
                if (current) setLoading(false);
            }
        };
        load();
        return () => { current = false; };
    }, [refreshVersion]);

    const visibleStatuses = Object.entries(statuses).filter(([key]) => !appliedFilter || key === appliedFilter);
    const unsettled = report ? report.totals.pending.balance + report.totals.partially_paid.balance + report.totals.payment_recorded.balance : 0;

    return <main className="po-report-page">
        <div className="po-report-shell">
            <header className="po-report-header">
                <div className="po-report-header-icon"><Inventory2OutlinedIcon /></div>
                <div>
                    <h1>Inventory value and supplier balance</h1>
                    <p>Compare your current stock value with what you still owe on purchase orders marked Delivery Completed.</p>
                </div>
            </header>
            <form className="po-report-filter-grid mb-3" onSubmit={event => { event.preventDefault(); setAppliedFilter(filter); }}>
                <TextField select label="Payment status" value={filter} onChange={event => setFilter(event.target.value)}>
                    <MenuItem value="">All payment statuses</MenuItem>
                    {Object.entries(statuses).map(([key, title]) => <MenuItem key={key} value={key}>{title}</MenuItem>)}
                </TextField>
                <div className="po-report-filter-actions">
                    <Button type="submit" variant="contained" disabled={loading || !report}>Apply filter</Button>
                    <Button type="button" variant="outlined" disabled={loading} onClick={() => setRefreshVersion(version => version + 1)}>Refresh values</Button>
                </div>
            </form>
            {loading && <LinearProgress aria-label="Loading inventory value" />}
            {error && <Alert severity="error">{error}</Alert>}
            {warning && <Alert severity="warning">{warning}</Alert>}
            {!loading && report && <>
                <section className="po-report-metrics">
                    <article><div><small>Total inventory value</small><strong>{formatAmount(report.total)}</strong></div></article>
                    <article><div><small>Known outstanding supplier balance</small><strong>{report.canVerify ? formatAmount(unsettled) : 'Unavailable'}</strong></div></article>
                    <article><div><small>Fully paid received POs</small><strong>{formatAmount(report.totals.completed.orderValue)}</strong></div></article>
                    <article><div><small>Received PO value with unverified payment</small><strong>{formatAmount(report.totals.unverified.orderValue)}</strong></div></article>
                </section>
                <section className="po-report-table-card">
                    <div className="po-report-table-toolbar"><div><h2>Received purchase orders by payment status</h2></div></div>
                    <div className="po-report-table-scroll">
                        <table className="table mb-0" aria-label="Received purchase order balances by payment status">
                            <thead><tr><th scope="col">Payment status</th><th scope="col" className="text-end">Orders</th><th scope="col" className="text-end">Order value</th><th scope="col" className="text-end">Outstanding balance</th></tr></thead>
                            <tbody>{visibleStatuses.map(([key, label]) => <tr key={key}>
                                <th scope="row"><span className={`po-report-status po-report-status-${key.replaceAll('_', '-')}`}>{label}</span></th>
                                <td className="text-end">{report.totals[key].count}</td>
                                <td className="text-end">{formatAmount(report.totals[key].orderValue)}</td>
                                <td className="text-end">{key === 'unverified' ? '—' : formatAmount(report.totals[key].balance)}</td>
                            </tr>)}</tbody>
                        </table>
                    </div>
                </section>
                <p className="text-muted mt-3">Stock value uses the default Product List view. Supplier balances cover received POs, including goods that may already have been sold. Credit card charges count as settled when their statements are paid, and cheques when they clear. Older payments without an Accounting record are shown as unverified.</p>
            </>}
        </div>
    </main>;
}
