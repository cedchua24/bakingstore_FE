import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import {
    ACCOUNTING_BRANCH_CONTEXT_KEY,
    ACCOUNTING_SOURCE,
    ensureAccountingSession,
    fetchAllAccountingPages,
} from './accountingApi';
import './RefundTransactionList.css';

const money = (amount, currency = 'PHP') => new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency,
}).format(amount);

const feeAmounts = (fee) => {
    const collected = Number(fee.amount);
    const paid = Number(fee.settled_amount || 0);
    return { collected, paid, outstanding: Math.max(0, collected - paid) };
};

const displayDate = (value) => value
    ? new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value))
    : '—';

const statusLabels = {
    held: 'Unpaid',
    partially_settled: 'Partially paid',
    settled: 'Paid',
};

export default function LalamoveList() {
    const [fees, setFees] = useState([]);
    const [version, setVersion] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        const load = async () => {
            setLoading(true);
            setError('');
            try {
                if (!await ensureAccountingSession()) {
                    throw new Error('Connect to Central Accounting to load Lalamove fees.');
                }
                const context = JSON.parse(localStorage.getItem(ACCOUNTING_BRANCH_CONTEXT_KEY) || 'null');
                const branchId = context?.accounting_branch?.id;
                if (!branchId) throw new Error('Central Accounting could not verify this branch.');

                const records = await fetchAllAccountingPages('/customer-payment-excess-allocations', {
                    purpose: 'delivery_fee',
                    branch_id: branchId,
                });
                if (active) setFees(records.filter(fee =>
                    fee.provider_name?.trim().toUpperCase() === 'LALAMOVE'
                    && fee.payment?.status === 'posted'
                    && fee.sales_invoice?.legacy_source === `${ACCOUNTING_SOURCE}.shop_order_transaction`
                ));
            } catch (requestError) {
                if (active) {
                    setFees([]);
                    setError(requestError.response?.data?.message || requestError.message || 'Lalamove fees could not be loaded.');
                }
            } finally {
                if (active) setLoading(false);
            }
        };
        load();
        return () => { active = false; };
    }, [version]);

    const totals = fees.reduce((byCurrency, fee) => {
        const currency = fee.currency || 'PHP';
        const total = byCurrency.get(currency) || { collected: 0, paid: 0, outstanding: 0 };
        const amounts = feeAmounts(fee);
        total.collected += amounts.collected;
        total.paid += amounts.paid;
        total.outstanding += amounts.outstanding;
        byCurrency.set(currency, total);
        return byCurrency;
    }, new Map());
    const totalLabel = (key) => Array.from(totals, ([currency, amounts]) => money(amounts[key], currency)).join(' · ') || money(0);

    return (
        <main className="refund-page">
            <section className="refund-hero">
                <h1>Lalamove Delivery Fees</h1>
                <button className="refund-refresh" type="button" disabled={loading} onClick={() => setVersion(value => value + 1)}>
                    <RefreshRoundedIcon fontSize="small" /> Refresh
                </button>
            </section>
            {!loading && !error && (
                <section className="refund-summary" aria-label="Lalamove totals">
                    <article><span>Delivery fees</span><strong>{fees.length}</strong></article>
                    <article><span>Collected</span><strong>{totalLabel('collected')}</strong></article>
                    <article><span>Paid to Lalamove</span><strong>{totalLabel('paid')}</strong></article>
                    <article className="refund-summary-due"><span>Outstanding</span><strong>{totalLabel('outstanding')}</strong></article>
                </section>
            )}
            <section className="refund-card" aria-label="Lalamove fees for this branch">
                {loading ? (
                    <div className="refund-loading" role="status"><CircularProgress size={28} /> Loading Lalamove fees…</div>
                ) : error ? (
                    <Alert severity="error">{error}</Alert>
                ) : (
                    <div className="refund-table-wrap">
                        <table className="refund-table">
                            <thead>
                                <tr><th>Order</th><th>Payment date</th><th>Collected</th><th>Paid</th><th>Outstanding</th><th>Status</th></tr>
                            </thead>
                            <tbody>
                                {fees.length === 0 && (
                                    <tr><td colSpan={6} className="refund-empty">No Lalamove fees found for this branch.</td></tr>
                                )}
                                {fees.map(fee => {
                                    const orderId = fee.sales_invoice.legacy_id;
                                    const { collected, paid, outstanding } = feeAmounts(fee);
                                    return (
                                        <tr key={fee.id}>
                                            <td>
                                                {orderId ? (
                                                    <Link to={`/shopOrderTransaction/completedShopOrderTransaction/${orderId}`}>
                                                        #{orderId}
                                                    </Link>
                                                ) : fee.sales_invoice.number}
                                            </td>
                                            <td>{displayDate(fee.payment.payment_date)}</td>
                                            <td>{money(collected, fee.currency)}</td>
                                            <td>{money(paid, fee.currency)}</td>
                                            <td className={outstanding > 0 ? 'refund-amount' : undefined}>{money(outstanding, fee.currency)}</td>
                                            <td>
                                                <Chip size="small" label={statusLabels[fee.status] || fee.status}
                                                    color={fee.status === 'settled' ? 'success' : 'warning'} />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}
