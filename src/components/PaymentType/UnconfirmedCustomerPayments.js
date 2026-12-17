import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ShopOrderTransactionService from '../ShopOrderTransaction/ShopOrderTransactionService';
import './UnconfirmedCustomerPayments.css';

const money = value => new Intl.NumberFormat('en-PH', {
    style: 'currency', currency: 'PHP', minimumFractionDigits: 2
}).format(Number(value || 0));

const displayDate = value => {
    if (!value) return 'Unknown date';
    const date = String(value).slice(0, 10);
    const parsed = new Date(`${date}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-PH', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
};

const UnconfirmedCustomerPayments = () => {
    const [filters, setFilters] = useState({ dateFrom: '', dateTo: '', payment_term_id: '', payment_type_po_id: '', is_pickup: '' });
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const loadReport = async (selectedFilters = filters) => {
        if (selectedFilters.dateFrom && selectedFilters.dateTo && selectedFilters.dateFrom > selectedFilters.dateTo) {
            setError('Date from must be on or before date to.');
            return;
        }

        setLoading(true);
        setError('');
        try {
            const request = {
                ...(selectedFilters.dateFrom && { dateFrom: selectedFilters.dateFrom }),
                ...(selectedFilters.dateTo && { dateTo: selectedFilters.dateTo }),
                ...(selectedFilters.payment_term_id && { payment_term_id: Number(selectedFilters.payment_term_id) }),
                ...(selectedFilters.payment_type_po_id && { payment_type_po_id: Number(selectedFilters.payment_type_po_id) }),
                ...(selectedFilters.is_pickup !== '' && { is_pickup: Number(selectedFilters.is_pickup) })
            };
            const response = await ShopOrderTransactionService.fetchUnconfirmedCustomerPaymentsV2(request);
            setReport(response.data || {});
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to load unconfirmed payments.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadReport(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const accounts = Array.isArray(report?.data) ? report.data : [];
    const accountTypes = Array.isArray(report?.account_types) ? report.account_types : [];
    const filterAccounts = (Array.isArray(report?.filter_accounts) ? report.filter_accounts : [])
        .filter(account => String(account.payment_term_id) === String(filters.payment_term_id));
    const selectedDateRange = report?.dateFrom && report?.dateTo
        ? `${report.dateFrom} – ${report.dateTo}`
        : report?.dateFrom
            ? `${report.dateFrom} onward`
            : report?.dateTo
                ? `Through ${report.dateTo}`
                : 'All dates';
    const dateGroups = Object.values(accounts.reduce((dates, group) => {
        const paymentAccount = group.payment_account || {};
        const accountDays = Array.isArray(group.days) ? group.days : [];

        accountDays.forEach(day => {
            const date = day.date || 'Unknown date';
            if (!dates[date]) dates[date] = { date, transactions: [], total: 0 };

            (Array.isArray(day.transactions) ? day.transactions : []).forEach(transaction => {
                dates[date].transactions.push({ ...transaction, paymentAccount });
                dates[date].total += Number(transaction.amount || 0);
            });
        });

        return dates;
    }, {})).sort((left, right) => right.date.localeCompare(left.date));

    return <main className="unconfirmed-payment-page">
        <header className="unconfirmed-payment-header">
            <div>
                <span>CUSTOMER PAYMENTS</span>
                <h1>Unconfirmed payments</h1>
                <p>Review unconfirmed incoming payments across all payment accounts.</p>
            </div>
            <Button as={Link} to="/poPaymentTypeList" variant="outline-secondary">Payment accounts</Button>
        </header>

        <section className="unconfirmed-payment-filter">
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
                <Form.Select value={filters.payment_term_id} onChange={event => setFilters({
                    ...filters,
                    payment_term_id: event.target.value,
                    payment_type_po_id: ''
                })}>
                    <option value="">All account types</option>
                    {accountTypes.map(type => <option key={type.id} value={type.id}>{type.payment_term}</option>)}
                </Form.Select>
            </Form.Group>
            {filters.payment_term_id && <Form.Group>
                <Form.Label>Payment account (optional)</Form.Label>
                <Form.Select value={filters.payment_type_po_id} onChange={event => setFilters({ ...filters, payment_type_po_id: event.target.value })}>
                    <option value="">All {accountTypes.find(type => String(type.id) === String(filters.payment_term_id))?.payment_term || ''} accounts</option>
                    {filterAccounts.map(account => <option key={account.id} value={account.id}>
                        #{account.id} · {account.account_name || account.bank_name || 'Unnamed account'}{account.bank_name && account.account_name ? ` · ${account.bank_name}` : ''}
                    </option>)}
                </Form.Select>
            </Form.Group>}
            <Form.Group>
                <Form.Label>Pickup status (optional)</Form.Label>
                <Form.Select
                    className={`pickup-status-select ${filters.is_pickup === '1' ? 'picked-up' : filters.is_pickup === '0' ? 'not-picked-up' : 'all-statuses'}`}
                    value={filters.is_pickup}
                    onChange={event => setFilters({ ...filters, is_pickup: event.target.value })}
                >
                    <option value="">All pickup statuses</option>
                    <option value="0">Not yet picked up</option>
                    <option value="1">Picked up</option>
                </Form.Select>
            </Form.Group>
            <Button onClick={() => loadReport()} disabled={loading}>
                {loading ? <><Spinner size="sm" /> Loading</> : 'View payments'}
            </Button>
            <Button variant="outline-secondary" disabled={loading} onClick={() => {
                const clearedFilters = { dateFrom: '', dateTo: '', payment_term_id: '', payment_type_po_id: '', is_pickup: '' };
                setFilters(clearedFilters);
                loadReport(clearedFilters);
            }}>Clear</Button>
        </section>

        {error && <Alert variant="danger">{error}</Alert>}
        {report && <>
            <section className="unconfirmed-payment-summary">
                <article><span>Unconfirmed amount</span><strong>{money(report.total_unconfirmed_amount)}</strong></article>
                <article><span>Transactions</span><strong>{report.total_count || 0}</strong></article>
                <article><span>Payment accounts</span><strong>{report.payment_account_count || 0}</strong></article>
                <article><span>Date range</span><strong className="date-range">{selectedDateRange}</strong></article>
            </section>

            {!loading && dateGroups.length === 0 ? <div className="unconfirmed-payment-empty">No unconfirmed customer payments match these filters.</div> :
                dateGroups.map(day => <section className="unconfirmed-payment-account unconfirmed-payment-date-group" key={day.date}>
                    <section className="unconfirmed-payment-day">
                        <div className="unconfirmed-payment-day-head">
                            <div><span>PAYMENT DATE</span><h3>{displayDate(day.date)}</h3></div>
                            <div><small>{day.transactions.length} transaction{day.transactions.length === 1 ? '' : 's'}</small><strong>{money(day.total)}</strong></div>
                        </div>
                        <div className="unconfirmed-payment-table-wrap"><table className="table unconfirmed-payment-table">
                            <thead><tr><th>Order</th><th>Customer</th><th>Shop</th><th>Account</th><th>Pickup</th><th>Confirmation</th><th>Amount</th></tr></thead>
                            <tbody>{day.transactions.map(row => <tr key={row.id}>
                                <td><Link to={`/shopOrderTransaction/completedShopOrderTransaction/${row.shop_order_transaction_id}`}>#{row.shop_order_transaction_id}</Link></td>
                                <td><strong>{row.requestor_name || '—'}</strong><small>{row.store_name || row.customer_type || ''}</small></td>
                                <td>{row.shop_name || '—'}</td>
                                <td><Link className="unconfirmed-payment-account-link" to={`/poPaymentType/${row.paymentAccount.id}/customerPayments`}>
                                    <strong>#{row.paymentAccount.id} · {row.paymentAccount.account_name || row.paymentAccount.bank_name || 'Unnamed account'}</strong>
                                </Link><small>{row.paymentAccount.payment_term || 'Account'}{row.paymentAccount.bank_name ? ` · ${row.paymentAccount.bank_name}` : ''}</small></td>
                                <td><span className={`unconfirmed-payment-pickup ${Number(row.is_pickup) === 1 ? 'picked-up' : 'not-picked-up'}`}>
                                    {Number(row.is_pickup) === 1 ? 'Picked up' : 'Not yet picked up'}
                                </span></td>
                                <td><span className="unconfirmed-payment-badge">✕ Unconfirmed</span></td>
                                <td className="amount">{money(row.amount)}</td>
                            </tr>)}</tbody>
                        </table></div>
                    </section>
                </section>)}
        </>}
    </main>;
};

export default UnconfirmedCustomerPayments;
