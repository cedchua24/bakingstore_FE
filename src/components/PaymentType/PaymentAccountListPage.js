import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { ensureAccountingSession, fetchAllAccountingPages } from '../Accounting/accountingApi';
import './PoPaymentType.css';

const accountTypes = {
    cash: 'Cash',
    bank_account: 'Bank account',
    checking_account: 'Checking account',
    e_wallet: 'E-wallet',
    credit_card: 'Credit card',
};

const paymentMethods = [
    { label: 'Cash', kinds: ['cash'] },
    { label: 'E-Wallet', kinds: ['e_wallet'] },
    { label: 'Cheque', kinds: ['checking_account'] },
    { label: 'Credit Card', kinds: ['credit_card'] },
    { label: 'Online Transfer', kinds: ['bank_account', 'checking_account'] },
];

const accountUsage = (account) => {
    const applications = (account.applications || []).map(application => application.type?.code);
    const supplier = (account.usable_for_payments || account.kind === 'credit_card')
        && applications.includes('purchase_order_payment');
    const customer = account.usable_for_receipts && applications.includes('customer_receipt');

    return <div className="po-payment-usage-badges">
        {supplier && <span className="is-supplier">Supplier</span>}
        {customer && <span className="is-customer">Customer</span>}
        {!supplier && !customer && <span className="is-unused">—</span>}
    </div>;
};

const availableAmount = (account) => {
    const amount = account.kind === 'credit_card'
        ? (account.available_credit ?? account.available_balance)
        : account.available_balance;
    if (amount == null) return '—';

    return new Intl.NumberFormat('en-PH', {
        style: 'currency',
        currency: account.currency || 'PHP',
    }).format(Number(amount));
};

const PaymentAccountListPage = () => {
    const [accounts, setAccounts] = useState([]);
    const [paymentMethod, setPaymentMethod] = useState('');
    const [userAccount, setUserAccount] = useState('');
    const [appliedFilters, setAppliedFilters] = useState({ paymentMethod: '', userAccount: '' });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let current = true;
        const loadAccounts = async () => {
            try {
                const token = await ensureAccountingSession();
                if (!token) throw new Error('Sign in to load Central Accounting payment accounts.');

                // The shared client sends the branch headers used by the Accounting API.
                const records = await fetchAllAccountingPages('/financial-accounts');
                if (current) setAccounts(records);
            } catch (requestError) {
                if (current) setError(
                    requestError.response?.data?.message || requestError.message || 'Unable to load payment accounts.'
                );
            } finally {
                if (current) setLoading(false);
            }
        };
        loadAccounts();
        return () => { current = false; };
    }, []);

    const holdersById = new Map();
    for (const account of accounts) {
        const holderId = account.account_holder ?? account.user_account?.id;
        if (holderId != null) {
            holdersById.set(String(holderId), account.user_account?.name || `User account ${holderId}`);
        }
    }
    const holders = [...holdersById.entries()].sort(([, left], [, right]) =>
        left.localeCompare(right, 'en', { sensitivity: 'base' })
    );
    const applyFilters = (event) => {
        event.preventDefault();
        setAppliedFilters({ paymentMethod, userAccount });
    };

    const matchingKinds = paymentMethods.find(method => method.label === appliedFilters.paymentMethod)?.kinds;
    const visibleAccounts = accounts.filter(account =>
        (!matchingKinds || matchingKinds.includes(account.kind)) &&
        (!appliedFilters.userAccount ||
            String(account.account_holder ?? account.user_account?.id) === appliedFilters.userAccount)
    );

    return <main className="po-payment-page payment-account-list-page">
        <header className="po-payment-page-header">
            <div>
                <span>PAYMENT SETTINGS</span>
                <h1>Payment Account List</h1>
                <p>View Central Accounting payment accounts available to this branch.</p>
            </div>
            {!loading && !error && <div className="po-payment-record-count" aria-live="polite">
                {visibleAccounts.length} {visibleAccounts.length === 1 ? 'account' : 'accounts'}
            </div>}
        </header>

        {error && <Alert variant="danger">{error}</Alert>}
        {loading && <div className="payment-account-list-loading"><Spinner animation="border" /><span>Loading payment accounts…</span></div>}
        {!loading && !error && <Form className="d-flex flex-wrap align-items-end gap-3 mb-3" aria-label="Payment account filters" onSubmit={applyFilters}>
            <Form.Group controlId="payment-account-method-filter">
                <Form.Label>Payment method</Form.Label>
                <Form.Select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value)}>
                    <option value="">All payment methods</option>
                    {paymentMethods.map(method => <option key={method.label}>{method.label}</option>)}
                </Form.Select>
            </Form.Group>
            <Form.Group controlId="payment-account-user-filter">
                <Form.Label>User account</Form.Label>
                <Form.Select value={userAccount} onChange={event => setUserAccount(event.target.value)}>
                    <option value="">All user accounts</option>
                    {holders.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </Form.Select>
            </Form.Group>
            <Button type="submit" variant="primary">Apply filters</Button>
        </Form>}
        {!loading && !error &&
            <section className="po-payment-card">
                <div className="po-payment-table-wrap">
                    <table className="table po-payment-table" aria-label="Branch payment accounts">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Type</th>
                                <th>Institution</th>
                                <th>Account</th>
                                <th>Number</th>
                                <th>Usage</th>
                                <th>Available balance / credit</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleAccounts.map(account => (
                                <tr key={account.id}>
                                    <td>{account.id}</td>
                                    <td>{accountTypes[account.kind] || account.kind}</td>
                                    <td>{account.institution?.name || '—'}</td>
                                    <td><strong>{account.name}</strong></td>
                                    <td>{account.masked_account_number || '—'}</td>
                                    <td>{accountUsage(account)}</td>
                                    <td>{availableAmount(account)}</td>
                                    <td>{account.is_active ? 'Active' : 'Inactive'}</td>
                                </tr>
                            ))}
                            {visibleAccounts.length === 0 && <tr><td colSpan={8}>
                                {accounts.length === 0
                                    ? 'No payment accounts are assigned to this branch.'
                                    : 'No payment accounts match these filters.'}
                            </td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>}
    </main>;
};

export default PaymentAccountListPage;
