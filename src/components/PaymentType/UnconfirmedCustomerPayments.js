import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ensureAccountingSession, fetchAllAccountingPages } from '../Accounting/accountingApi';
import './UnconfirmedCustomerPayments.css';

const money = (value, currency = 'PHP') => new Intl.NumberFormat('en-PH', {
    style: 'currency', currency, minimumFractionDigits: 2
}).format(Number(value || 0));

const totalAmount = (rows) => {
    const totals = new Map();
    for (const row of rows) {
        totals.set(row.currency, (totals.get(row.currency) || 0) + Number(row.amount));
    }
    return [...totals].map(([currency, amount]) => money(amount, currency)).join(' / ') || money(0);
};

const accountTypes = {
    cash: 'Cash',
    bank_account: 'Bank account',
    e_wallet: 'E-wallet',
};
const emptyFilters = { dateFrom: '', dateTo: '', kind: '', accountId: '' };

const displayDate = value => {
    if (!value) return 'Unknown date';
    const date = String(value).slice(0, 10);
    const parsed = new Date(`${date}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-PH', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
};

const UnconfirmedCustomerPayments = () => {
    const [filters, setFilters] = useState(emptyFilters);
    const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
    const [rows, setRows] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filterError, setFilterError] = useState('');

    useEffect(() => {
        let current = true;
        const load = async () => {
            try {
                const token = await ensureAccountingSession();
                if (!token) throw new Error('Sign in to load Central Accounting payments.');

                const records = await fetchAllAccountingPages('/integrations/unconfirmed-customer-payments');
                if (current) setRows(records);
            } catch (requestError) {
                if (current) setError(requestError.response?.data?.message || requestError.message || 'Unable to load unconfirmed payments.');
            } finally {
                if (current) setLoading(false);
            }
        };
        load();
        return () => { current = false; };
    }, []);

    const applyFilters = (event) => {
        event.preventDefault();
        if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
            setFilterError('Date from must be on or before date to.');
            return;
        }
        setFilterError('');
        setAppliedFilters(filters);
    };

    const showAllDates = () => {
        const nextFilters = { ...filters, dateFrom: '', dateTo: '' };
        setFilters(nextFilters);
        setAppliedFilters(nextFilters);
        setFilterError('');
    };

    const accounts = new Map((rows || []).map(row => [row.account.id, row.account]));
    const filterAccounts = [...accounts.values()]
        .filter(account => !filters.kind || account.kind === filters.kind)
        .sort((left, right) => left.name.localeCompare(right.name));
    const { dateFrom, dateTo, kind, accountId } = appliedFilters;
    const selectedDateRange = dateFrom && dateTo ? `${dateFrom} – ${dateTo}`
        : dateFrom ? `${dateFrom} onward`
            : dateTo ? `Through ${dateTo}` : 'All dates';
    const visibleRows = (rows || []).filter(row =>
        (!dateFrom || row.payment_date >= dateFrom) &&
        (!dateTo || row.payment_date <= dateTo) &&
        (!kind || row.account.kind === kind) &&
        (!accountId || String(row.account.id) === accountId)
    );
    const dates = new Map();
    for (const row of visibleRows) {
        const date = row.payment_date || '';
        if (!dates.has(date)) dates.set(date, []);
        dates.get(date).push(row);
    }
    const dateGroups = [...dates].sort(([left], [right]) => right.localeCompare(left));

    return <main className="unconfirmed-payment-page">
        <header className="unconfirmed-payment-header">
            <div>
                <span>CUSTOMER PAYMENTS</span>
                <h1>Unconfirmed payments</h1>
                <p>Review unconfirmed Central Accounting customer payments for this branch.</p>
            </div>
            <Button as={Link} to="/poPaymentTypeList" variant="outline-secondary">Payment accounts</Button>
        </header>

        <Form className="unconfirmed-payment-filter" onSubmit={applyFilters}>
            <Form.Group>
                <Form.Label>Date from (optional)</Form.Label>
                <Form.Control type="date" value={filters.dateFrom} onChange={event => setFilters({ ...filters, dateFrom: event.target.value })} />
            </Form.Group>
            <Form.Group>
                <Form.Label>Date to (optional)</Form.Label>
                <Form.Control type="date" value={filters.dateTo} onChange={event => setFilters({ ...filters, dateTo: event.target.value })} />
            </Form.Group>
            <Form.Group>
                <Form.Label>Account type (optional)</Form.Label>
                <Form.Select value={filters.kind} onChange={event => setFilters({
                    ...filters,
                    kind: event.target.value,
                    accountId: ''
                })}>
                    <option value="">All account types</option>
                    {Object.entries(accountTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Form.Select>
            </Form.Group>
            <Form.Group>
                <Form.Label>Payment account (optional)</Form.Label>
                <Form.Select value={filters.accountId} onChange={event => setFilters({ ...filters, accountId: event.target.value })}>
                    <option value="">All payment accounts</option>
                    {filterAccounts.map(account => <option key={account.id} value={account.id}>
                        #{account.id} · {account.name}{account.institution ? ` · ${account.institution}` : ''}
                    </option>)}
                </Form.Select>
            </Form.Group>
            <Button type="submit" disabled={loading || Boolean(error)}>
                {loading ? <><Spinner size="sm" /> Loading</> : 'View payments'}
            </Button>
            <Button type="button" variant="outline-primary" disabled={loading || Boolean(error)} onClick={showAllDates}>
                All dates
            </Button>
            <Button type="button" variant="outline-secondary" disabled={loading} onClick={() => {
                setFilters(emptyFilters);
                setAppliedFilters(emptyFilters);
                setFilterError('');
            }}>Clear</Button>
        </Form>

        {(error || filterError) && <Alert variant="danger">{error || filterError}</Alert>}
        {rows && <>
            <section className="unconfirmed-payment-summary">
                <article><span>Unconfirmed amount</span><strong>{totalAmount(visibleRows)}</strong></article>
                <article><span>Payment lines</span><strong>{visibleRows.length}</strong></article>
                <article><span>Payment accounts</span><strong>{new Set(visibleRows.map(row => row.account.id)).size}</strong></article>
                <article><span>Date range</span><strong className="date-range">{selectedDateRange}</strong></article>
            </section>

            {!loading && dateGroups.length === 0 ? <div className="unconfirmed-payment-empty">No unconfirmed customer payments match these filters.</div> :
                dateGroups.map(([date, payments]) => <section className="unconfirmed-payment-account unconfirmed-payment-date-group" key={date}>
                    <section className="unconfirmed-payment-day">
                        <div className="unconfirmed-payment-day-head">
                            <div><span>PAYMENT DATE</span><h3>{displayDate(date)}</h3></div>
                            <div><small>{payments.length} payment {payments.length === 1 ? 'line' : 'lines'}</small><strong>{totalAmount(payments)}</strong></div>
                        </div>
                        <div className="unconfirmed-payment-table-wrap"><table className="table unconfirmed-payment-table">
                            <thead><tr><th>Order</th><th>Customer</th><th>Shop</th><th>Account</th><th>Confirmation</th><th>Amount</th></tr></thead>
                            <tbody>{payments.map(row => <tr key={row.id}>
                                <td><Link to={`/shopOrderTransaction/completedShopOrderTransaction/${row.external_order_id}`}>#{row.external_order_id}</Link></td>
                                <td><strong>{row.customer_name || '—'}</strong></td>
                                <td>{row.branch_name}</td>
                                <td><strong>#{row.account.id} · {row.account.name}</strong>
                                    <small>{[row.payment_method, row.account.institution].filter(Boolean).join(' · ')}</small></td>
                                <td><span className="unconfirmed-payment-badge">✕ Unconfirmed</span></td>
                                <td className="amount">{money(row.amount, row.currency)}</td>
                            </tr>)}</tbody>
                        </table></div>
                    </section>
                </section>)}
        </>}
    </main>;
};

export default UnconfirmedCustomerPayments;
