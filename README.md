# stellar-escrow-lite

Decentralized milestone-based buyer/seller escrow smart contract protocol on Stellar and Soroban with arbiter dispute resolution and automated deadline refunds.

## Overview

**stellar-escrow-lite** provides trustless escrow infrastructure for commercial agreements, freelance milestones, and OTC asset swaps. It removes counterparty risk by locking buyer collateral in an immutable Soroban smart contract until project deliverables or milestone conditions are satisfied.

The protocol incorporates:
1. **Milestone Tracking**: Deliverable checkpoints recorded on-chain by the seller.
2. **Mutual Release & Refund**: Direct buyer approval for release or seller-issued refund.
3. **Neutral Arbitration**: Dedicated arbiter role empowered to resolve disputed contracts with custom fund splits.
4. **Deadline Timeout Protection**: Built-in timeout mechanism permitting buyer refund if the seller defaults past the agreement deadline.

## Features

- **Soroban State Machine**: Strict state transitions (`Created` $\to$ `Funded` $\to$ `Released` / `Refunded` / `Disputed`).
- **Milestone Deliverable Auditing**: Multi-stage progress tracking before final release.
- **Arbiter Dispute Resolution**: Proportional split execution resolving deadlocks without platform lockup.
- **Anti-Griefing Timeout**: Guaranteed refund rights after agreed timestamp expiry.
- **Multi-Role DApp Console**: Instant role-switching interface between Buyer, Seller, and Arbiter.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    React + TypeScript UI                    │
├──────────────────────────────┬──────────────────────────────┤
│  Buyer / Seller / Arbiter UI │  Lifecycle Timeline Monitor  │
└──────────────┬───────────────┴──────────────┬───────────────┘
               │                              │
               ▼                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   Soroban Smart Contract                    │
│                                                             │
│   • initialize(buyer, seller, arbiter, token, amount, ...)  │
│   • deposit()                                               │
│   • complete_milestone()                                    │
│   • release(caller)                                         │
│   • refund(caller)                                          │
│   • raise_dispute(caller)                                   │
│   • resolve_dispute(seller_amount, buyer_amount)            │
└─────────────────────────────────────────────────────────────┘
```

- **Smart Contract**: Rust + `soroban-sdk` v22
- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons, Vite
- **Network**: Stellar / Soroban Testnet

## Security Model

- **Authorization Checks**: All state-modifying functions require explicit signature verification (`caller.require_auth()`).
- **Contract Solvency**: Contract only ever transfers tokens held in its current instance balance and zeroes out states before transfer.
- **Timelock Guarantees**: Ledger timestamps are verified against consensus blocks preventing false early refunds.

## Tech Stack

- **Smart Contract**: Rust, `soroban-sdk`
- **Frontend**: TypeScript, React 18, Tailwind CSS, Vite
- **Testing**: `cargo test` (`soroban-sdk/testutils`), Vitest

## Getting Started

### Prerequisites

- Rust & Cargo (1.80+)
- Node.js 18+ & npm

### Smart Contract Testing & Build

```bash
# Run contract unit tests
cargo test

# Build WASM binary
cargo build --target wasm32-unknown-unknown --release
```

### Frontend Development

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Run frontend tests
npm test

# Build production bundle
npm run build
```

## Testing

- **Rust Contract Tests**: Tests the full lifecycle from deposit to completion, timeout refunds, and arbitration splits.
- **Client Tests**: Tests deadline evaluation, milestone progress mathematics, and arbitration split sum validation.

## License

This project is licensed under the [MIT License](LICENSE).
