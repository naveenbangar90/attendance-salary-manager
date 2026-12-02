import { describe, it, expect } from 'vitest';
import { advanceLimit } from '../advanceLogic.js';
import { getSuggestedEmiDeduction } from '../calculations.js';

// ₹6,000 a month = ₹200 a day on the 30-day rule.
const emp = { id: 'e1', monthlySalary: 6000, joiningDate: '2026-01-01', status: 'Active' };
const settings = { totalWorkingDays: 30 };
const loanEmi = { id: 'l1', employeeId: 'e1', kind: 'loan', repaymentType: 'EMI', emiAmount: 500, emiStartMonth: '2026-11', remainingAmount: 5000, status: 'Pending' };

describe('advanceLimit (strict advance against this month\'s salary)', () => {
  it('the example: 10 days earned ₹2,000, EMI ₹500 → at most ₹1,500', () => {
    const r = advanceLimit({ employee: emp, date: '2026-12-10', attendance: [], advances: [loanEmi], settings });
    expect(r).toMatchObject({ daysSoFar: 10, earned: 2000, emiDue: 500, max: 1500 });
  });

  it('absences so far reduce it', () => {
    const attendance = [{ employeeId: 'e1', date: '2026-12-03', status: 'Absent' }, { employeeId: 'e1', date: '2026-12-04', status: 'Half Day' }];
    expect(advanceLimit({ employee: emp, date: '2026-12-10', attendance, advances: [], settings }).max).toBe(1700);
  });

  it('an advance already given this month counts against it, and is deducted in full that month', () => {
    const given = { id: 'a1', employeeId: 'e1', kind: 'loan', againstSalary: true, repaymentType: 'EMI', emiAmount: 1000, emiStartMonth: '2026-12', remainingAmount: 1000, status: 'Pending' };
    const r = advanceLimit({ employee: emp, date: '2026-12-10', attendance: [], advances: [loanEmi, given], settings });
    expect(r.max).toBe(500);
    expect(getSuggestedEmiDeduction([loanEmi, given], 'e1', '2026-12')).toBe(1500);
    // …but not when editing that same advance.
    expect(advanceLimit({ employee: emp, date: '2026-12-10', attendance: [], advances: [loanEmi, given], settings, excludeId: 'a1' }).max).toBe(1500);
  });

  it('never negative; a mid-month joiner only counts days since joining', () => {
    expect(advanceLimit({ employee: emp, date: '2026-12-02', attendance: [], advances: [loanEmi], settings }).max).toBe(0);
    expect(advanceLimit({ employee: { ...emp, joiningDate: '2026-12-06' }, date: '2026-12-10', attendance: [], advances: [], settings }).max).toBe(1000);
  });
});
