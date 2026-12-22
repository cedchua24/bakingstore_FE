import { calculateCustomerOrderBalance } from './customerOrderBalance';

describe('calculateCustomerOrderBalance', () => {
    it('uses the current order total when the old payment was voided', () => {
        expect(calculateCustomerOrderBalance({
            balance: '85.0000',
            order_payment: '0.0000',
            total_payment: '0.0000',
        }, 1045)).toBe(1045);
    });

    it('subtracts only active payments applied to the order', () => {
        expect(calculateCustomerOrderBalance({
            balance: '960.0000',
            order_payment: '85.0000',
            total_payment: '85.0000',
        }, 1045)).toBe(960);
    });

    it('keeps the central balance until the branch total is available', () => {
        expect(calculateCustomerOrderBalance({ balance: '85.0000' }, 0)).toBe(85);
    });
});
