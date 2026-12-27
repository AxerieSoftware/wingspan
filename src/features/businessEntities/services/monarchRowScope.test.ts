import { describe, expect, it } from 'vitest';
import type { RecurrenceGroupAccount } from '../../../monarch/api/models/recurrenceGroupAccount';
import type { ScopedMembership } from './entityMembership';
import { MonarchRowScope } from './monarchRowScope';

const householdOnly = { includesAccount: (accountId?: string) => accountId === 'checking' } as unknown as ScopedMembership;

const endedBusinessExpense = (name: string, isPaid: boolean): RecurrenceGroupAccount => ({ id: name, name, isActive: false, isPaid, recurringType: 'expense', amount: -75, accountIds: ['contoso'] });

describe('hiddenInactiveCount', () => {
	const groups = [endedBusinessExpense('Glaze Supplier', false), endedBusinessExpense('Clay Supplier', true)];

	it('leaves out items paid that month in the month view, which Monarch lists above the footer', () => {
		expect(new MonarchRowScope(groups, householdOnly, 'month').hiddenInactiveCount('expenses')).toBe(1);
	});

	it('counts every hidden inactive item in the All view', () => {
		expect(new MonarchRowScope(groups, householdOnly, 'all').hiddenInactiveCount('expenses')).toBe(2);
	});
});
