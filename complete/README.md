# Akofa Mining Rewards (Hardhat)

This is the smart contract subproject for the Nexus Wallet app.

## Setup

1. Copy `.env.example` to `.env` and set your values.
2. Install dependencies (from repo root, or inside `contracts/` folder):

```bash
npm install
```

## Compile

```bash
npm run compile
```

## Deploy to local Hardhat

```bash
npx hardhat node
# in another terminal
cd contracts
npm run deploy
```

## Contracts

- `contracts/AkofaRewards.sol`: ERC-20 reward token with owner-only reward issuance.
