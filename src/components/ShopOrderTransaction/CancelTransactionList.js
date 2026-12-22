import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import ShopOrderTransactionService from './ShopOrderTransactionService';

const money = (value) => new Intl.NumberFormat('en-PH', {
    style: 'currency', currency: 'PHP',
}).format(Number(value || 0));

const dateTime = (value) => value ? new Date(value).toLocaleString() : '—';

const CancelTransactionList = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [dates, setDates] = useState({ date_from: '', date_to: '' });

    const loadOrders = async () => {
        setLoading(true);
        setError('');
        try {
            const response = await ShopOrderTransactionService.fetchCancelledOrders(dates);
            setOrders(Array.isArray(response.data?.data) ? response.data.data : []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Cancelled orders could not be loaded.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOrders();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const visibleOrders = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return orders;
        return orders.filter((order) => [
            order.id, order.shop_name, order.customer_name, order.store_name,
            order.customer_type, order.cancelled_by_name, order.cancellation_reason,
        ].some((value) => String(value ?? '').toLowerCase().includes(term)));
    }, [orders, search]);

    const totalValue = visibleOrders.reduce((sum, order) => sum + Number(order.original_total || 0), 0);

    return (
        <Box sx={{ bgcolor: '#f4f7fb', minHeight: '100vh', p: { xs: 2, md: 4 } }}>
            <Box sx={{ maxWidth: 1400, mx: 'auto' }}>
                <Paper elevation={0} sx={{ p: { xs: 2.5, md: 3.5 }, mb: 2.5, borderRadius: 3, bgcolor: '#173b5f', color: '#fff' }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2} alignItems={{ sm: 'center' }}>
                        <Stack direction="row" spacing={2} alignItems="center">
                            <Box sx={{ width: 52, height: 52, borderRadius: 2, bgcolor: 'rgba(255,255,255,.14)', display: 'grid', placeItems: 'center' }}><CancelOutlinedIcon /></Box>
                            <Box>
                                <Typography variant="overline" sx={{ color: '#9ed0ff', letterSpacing: 1.2 }}>Customer orders</Typography>
                                <Typography variant="h4" sx={{ fontWeight: 800 }}>Cancelled Orders</Typography>
                                <Typography sx={{ color: 'rgba(255,255,255,.76)' }}>Retained order records with cancellation date, reason, and employee.</Typography>
                            </Box>
                        </Stack>
                        <Button variant="outlined" startIcon={<RefreshRoundedIcon />} onClick={loadOrders} disabled={loading}
                            sx={{ color: '#fff', borderColor: 'rgba(255,255,255,.55)', '&:hover': { borderColor: '#fff' } }}>Refresh</Button>
                    </Stack>
                </Paper>

                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
                    <Paper elevation={0} sx={{ flex: 1, p: 2.25, border: '1px solid #dde5ef', borderRadius: 2.5 }}>
                        <Typography color="text.secondary" variant="body2">Cancelled orders</Typography><Typography variant="h5" sx={{ fontWeight: 800 }}>{visibleOrders.length}</Typography>
                    </Paper>
                    <Paper elevation={0} sx={{ flex: 1, p: 2.25, border: '1px solid #dde5ef', borderRadius: 2.5 }}>
                        <Typography color="text.secondary" variant="body2">Original order value</Typography><Typography variant="h5" sx={{ fontWeight: 800 }}>{money(totalValue)}</Typography>
                    </Paper>
                </Stack>

                <Paper elevation={0} sx={{ border: '1px solid #dde5ef', borderRadius: 3, overflow: 'hidden' }}>
                    <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} sx={{ p: 2 }} alignItems={{ lg: 'center' }}>
                        <TextField size="small" placeholder="Search order, customer, employee, or reason" value={search}
                            onChange={(event) => setSearch(event.target.value)} InputProps={{ startAdornment: <SearchRoundedIcon sx={{ mr: 1, color: 'text.secondary' }} /> }} sx={{ minWidth: { lg: 360 }, flex: 1 }} />
                        <TextField size="small" label="Cancelled from" type="date" value={dates.date_from} onChange={(event) => setDates((current) => ({ ...current, date_from: event.target.value }))} InputLabelProps={{ shrink: true }} />
                        <TextField size="small" label="Cancelled to" type="date" value={dates.date_to} onChange={(event) => setDates((current) => ({ ...current, date_to: event.target.value }))} InputLabelProps={{ shrink: true }} />
                        <Button variant="contained" onClick={loadOrders} disabled={loading}>Apply</Button>
                    </Stack>

                    <TableContainer><Table sx={{ minWidth: 950 }}>
                        <TableHead sx={{ bgcolor: '#f2f6fa' }}><TableRow>
                            <TableCell>Order</TableCell><TableCell>Customer</TableCell><TableCell>Shop</TableCell><TableCell>Original order</TableCell>
                            <TableCell>Cancelled</TableCell><TableCell>Cancelled by</TableCell><TableCell>Reason</TableCell><TableCell align="center">Details</TableCell>
                        </TableRow></TableHead>
                        <TableBody>
                            {loading && <TableRow><TableCell colSpan={8} align="center" sx={{ py: 7 }}><CircularProgress size={28} /></TableCell></TableRow>}
                            {!loading && visibleOrders.length === 0 && <TableRow><TableCell colSpan={8} align="center" sx={{ py: 7 }}><CancelOutlinedIcon color="disabled" sx={{ fontSize: 38, mb: 1 }} /><Typography sx={{ fontWeight: 700 }}>No cancelled orders found</Typography></TableCell></TableRow>}
                            {!loading && visibleOrders.map((order) => <TableRow key={order.id} hover>
                                <TableCell><Typography sx={{ fontWeight: 800 }}>#{order.id}</Typography><Chip size="small" label="CANCELLED" color="error" variant="outlined" /></TableCell>
                                <TableCell><Typography sx={{ fontWeight: 700 }}>{order.customer_name || '—'}</Typography><Typography variant="caption" color="text.secondary">{order.store_name || order.customer_type}</Typography></TableCell>
                                <TableCell>{order.shop_name || '—'}</TableCell>
                                <TableCell><Typography sx={{ fontWeight: 700 }}>{money(order.original_total)}</Typography><Typography variant="caption" color="text.secondary">{order.cancelled_product_count} products · {order.original_quantity} qty</Typography></TableCell>
                                <TableCell>{dateTime(order.cancelled_at)}</TableCell><TableCell>{order.cancelled_by_name || 'Unknown'}</TableCell><TableCell>{order.cancellation_reason || '—'}</TableCell>
                                <TableCell align="center"><Tooltip title="View cancelled products"><IconButton component={Link} to={`/shopOrderTransaction/addProductShopOrderTransaction/${order.id}?tab=cancelled`} color="primary"><VisibilityOutlinedIcon /></IconButton></Tooltip></TableCell>
                            </TableRow>)}
                        </TableBody>
                    </Table></TableContainer>
                </Paper>
            </Box>
        </Box>
    );
};

export default CancelTransactionList;
