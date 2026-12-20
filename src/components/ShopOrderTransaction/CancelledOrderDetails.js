import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ShopOrderTransactionService from './ShopOrderTransactionService';

const money = (value) => new Intl.NumberFormat('en-PH', {
    style: 'currency', currency: 'PHP',
}).format(Number(value || 0));

const dateTime = (value) => value ? new Date(value).toLocaleString() : '—';

const CancelledOrderDetails = () => {
    const { id } = useParams();
    const [data, setData] = useState({ transaction: null, items: [], movements: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        setLoading(true);
        ShopOrderTransactionService.fetchCancelledOrderDetails(id)
            .then((response) => setData(response.data))
            .catch((requestError) => setError(requestError.response?.data?.message || 'Cancelled order details could not be loaded.'))
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) return <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>;

    const transaction = data.transaction;
    const items = Array.isArray(data.items) ? data.items : [];
    const movements = Array.isArray(data.movements) ? data.movements : [];
    const originalQuantity = items.reduce((sum, item) => sum + Number(item.shop_order_quantity || 0), 0);
    const originalTotal = items.reduce((sum, item) => sum + Number(item.shop_order_total_price || 0), 0);

    return (
        <Box sx={{ bgcolor: '#f4f7fb', minHeight: '100vh', p: { xs: 2, md: 4 } }}>
            <Box sx={{ maxWidth: 1300, mx: 'auto' }}>
                <Button component={Link} to="/shopOrderTransaction/cancelTransactionList" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>Cancelled orders</Button>
                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                {transaction && <>
                    <Paper elevation={0} sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 3, bgcolor: '#173b5f', color: '#fff', mb: 2.5 }}>
                        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2}>
                            <Stack direction="row" spacing={2} alignItems="center">
                                <Box sx={{ width: 54, height: 54, borderRadius: 2, bgcolor: 'rgba(255,255,255,.14)', display: 'grid', placeItems: 'center' }}><CancelOutlinedIcon /></Box>
                                <Box><Typography variant="overline" sx={{ color: '#9ed0ff' }}>Cancelled customer order</Typography><Typography variant="h4" sx={{ fontWeight: 800 }}>Order #{transaction.id}</Typography><Typography sx={{ color: 'rgba(255,255,255,.75)' }}>{transaction.customer_name} · {transaction.shop_name}</Typography></Box>
                            </Stack>
                            <Box sx={{ textAlign: { md: 'right' } }}><Chip label="CANCELLED" color="error" sx={{ mb: 1 }} /><Typography variant="body2">{dateTime(transaction.cancelled_at)}</Typography><Typography variant="body2">by {transaction.cancelled_by_name || 'Unknown'}</Typography></Box>
                        </Stack>
                    </Paper>

                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
                        <Paper elevation={0} sx={{ flex: 1, p: 2.25, border: '1px solid #dde5ef', borderRadius: 2.5 }}><Typography color="text.secondary">Cancelled products</Typography><Typography variant="h5" sx={{ fontWeight: 800 }}>{items.length}</Typography></Paper>
                        <Paper elevation={0} sx={{ flex: 1, p: 2.25, border: '1px solid #dde5ef', borderRadius: 2.5 }}><Typography color="text.secondary">Original quantity</Typography><Typography variant="h5" sx={{ fontWeight: 800 }}>{originalQuantity}</Typography></Paper>
                        <Paper elevation={0} sx={{ flex: 1, p: 2.25, border: '1px solid #dde5ef', borderRadius: 2.5 }}><Typography color="text.secondary">Original value</Typography><Typography variant="h5" sx={{ fontWeight: 800 }}>{money(originalTotal)}</Typography></Paper>
                    </Stack>

                    <Paper elevation={0} sx={{ border: '1px solid #dde5ef', borderRadius: 3, overflow: 'hidden', mb: 2.5 }}>
                        <Box sx={{ p: 2.5 }}><Stack direction="row" spacing={1.25} alignItems="center"><Inventory2OutlinedIcon color="primary" /><Box><Typography variant="h6" sx={{ fontWeight: 800 }}>Cancelled product items</Typography><Typography variant="body2" color="text.secondary">{transaction.cancellation_reason || 'Customer order cancelled'}</Typography></Box></Stack></Box>
                        <TableContainer><Table sx={{ minWidth: 850 }}><TableHead sx={{ bgcolor: '#f2f6fa' }}><TableRow><TableCell>Product</TableCell><TableCell>Unit</TableCell><TableCell>Quantity</TableCell><TableCell>Price</TableCell><TableCell>Total</TableCell><TableCell>Cancelled by</TableCell><TableCell>Reason</TableCell></TableRow></TableHead>
                            <TableBody>
                                {items.length === 0 && <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}><Typography sx={{ fontWeight: 700 }}>No retained product rows</Typography><Typography variant="body2" color="text.secondary">This is a legacy cancellation made before product-row retention was enabled.</Typography></TableCell></TableRow>}
                                {items.map((item) => <TableRow key={item.id} hover><TableCell><Typography sx={{ fontWeight: 700 }}>{item.product_name}</Typography><Typography variant="caption" color="text.secondary">{item.pieces_per_pack} pcs / {item.packaging || 'Pack'}</Typography></TableCell><TableCell>{item.business_type === 'WHOLESALE' ? item.packaging : item.variation}</TableCell><TableCell>{item.shop_order_quantity}</TableCell><TableCell>{money(item.shop_order_price)}</TableCell><TableCell sx={{ fontWeight: 700 }}>{money(item.shop_order_total_price)}</TableCell><TableCell>{item.cancelled_by_name || transaction.cancelled_by_name || 'Unknown'}</TableCell><TableCell>{item.cancellation_reason || '—'}</TableCell></TableRow>)}
                            </TableBody></Table></TableContainer>
                    </Paper>

                    <Paper elevation={0} sx={{ border: '1px solid #dde5ef', borderRadius: 3, overflow: 'hidden' }}>
                        <Box sx={{ p: 2.5 }}><Stack direction="row" spacing={1.25} alignItems="center"><HistoryRoundedIcon color="primary" /><Box><Typography variant="h6" sx={{ fontWeight: 800 }}>Inventory reversal history</Typography><Typography variant="body2" color="text.secondary">Stock returned when the items were cancelled.</Typography></Box></Stack></Box>
                        <TableContainer><Table sx={{ minWidth: 800 }}><TableHead sx={{ bgcolor: '#f2f6fa' }}><TableRow><TableCell>Date</TableCell><TableCell>Product</TableCell><TableCell>Type</TableCell><TableCell>Piece change</TableCell><TableCell>Balance</TableCell><TableCell>User</TableCell></TableRow></TableHead>
                            <TableBody>
                                {movements.length === 0 && <TableRow><TableCell colSpan={6} align="center" sx={{ py: 5 }}>No linked movement records available.</TableCell></TableRow>}
                                {movements.map((movement) => <TableRow key={movement.id}><TableCell>{dateTime(movement.occurred_at)}</TableCell><TableCell sx={{ fontWeight: 700 }}>{movement.product_name}</TableCell><TableCell><Chip size="small" label={movement.movement_type} color={Number(movement.quantity_change_pc) >= 0 ? 'success' : 'error'} variant="outlined" /></TableCell><TableCell sx={{ color: Number(movement.quantity_change_pc) >= 0 ? 'success.main' : 'error.main', fontWeight: 700 }}>{Number(movement.quantity_change_pc) >= 0 ? '+' : ''}{movement.quantity_change_pc} pc</TableCell><TableCell>{movement.quantity_before_pc} → {movement.quantity_after_pc} pc</TableCell><TableCell>{movement.user_name || 'System'}</TableCell></TableRow>)}
                            </TableBody></Table></TableContainer>
                    </Paper>
                </>}
            </Box>
        </Box>
    );
};

export default CancelledOrderDetails;
