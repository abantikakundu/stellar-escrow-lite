export type EscrowState = 'Created' | 'Funded' | 'Released' | 'Refunded' | 'Disputed';
export type UserRole = 'buyer' | 'seller' | 'arbiter';

export interface EscrowAgreement {
  id: string;
  contractAddress: string;
  buyerAddress: string;
  sellerAddress: string;
  arbiterAddress: string;
  tokenSymbol: string;
  totalAmount: number;
  deadlineTimestamp: number;
  state: EscrowState;
  totalMilestones: number;
  completedMilestones: number;
  disputeNotes?: string;
  settlementSplit?: {
    sellerAmount: number;
    buyerAmount: number;
  };
}

/**
 * Checks if current time has surpassed deadline
 */
export function isDeadlineExpired(deadlineTimestampSec: number, currentTimestampSec: number): boolean {
  return currentTimestampSec >= deadlineTimestampSec;
}

/**
 * Calculates milestone completion percentage
 */
export function calculateMilestoneProgress(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

/**
 * Validates arbitration split amounts
 */
export function validateArbitrationSplit(
  totalAmount: number,
  sellerAmount: number,
  buyerAmount: number
): { valid: boolean; error?: string } {
  if (sellerAmount < 0 || buyerAmount < 0) {
    return { valid: false, error: 'Split amounts cannot be negative.' };
  }
  const sum = Number((sellerAmount + buyerAmount).toFixed(4));
  const expected = Number(totalAmount.toFixed(4));
  if (sum !== expected) {
    return {
      valid: false,
      error: `Sum of split (${sum}) must equal total escrow amount (${expected}).`,
    };
  }
  return { valid: true };
}
