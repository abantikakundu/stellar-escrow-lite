import { describe, it, expect } from 'vitest';
import {
  isDeadlineExpired,
  calculateMilestoneProgress,
  validateArbitrationSplit,
} from '../src/lib/escrowClient';

describe('Escrow Client Math & State Engine', () => {
  it('detects deadline expiration accurately', () => {
    expect(isDeadlineExpired(1000, 999)).toBe(false);
    expect(isDeadlineExpired(1000, 1000)).toBe(true);
    expect(isDeadlineExpired(1000, 1005)).toBe(true);
  });

  it('calculates milestone progress percentages correctly', () => {
    expect(calculateMilestoneProgress(0, 4)).toBe(0);
    expect(calculateMilestoneProgress(2, 4)).toBe(50);
    expect(calculateMilestoneProgress(4, 4)).toBe(100);
    expect(calculateMilestoneProgress(5, 4)).toBe(100);
  });

  it('validates arbitration split calculations', () => {
    const valid = validateArbitrationSplit(100, 60, 40);
    expect(valid.valid).toBe(true);

    const invalidSum = validateArbitrationSplit(100, 50, 40);
    expect(invalidSum.valid).toBe(false);
    expect(invalidSum.error).toBeDefined();

    const negativeAmount = validateArbitrationSplit(100, -10, 110);
    expect(negativeAmount.valid).toBe(false);
  });
});
