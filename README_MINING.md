Mining feature integration
==========================

This project now includes an integrated mining backend in `server.ts` that uses Supabase to store issued nonces.

Setup
-----

1. Ensure the following env vars are set in the project root `.env` or environment:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (frontend)
- `SIGNER_PRIVATE_KEY` (server signing key for claims)
- `VITE_MINING_CONTRACT_ADDRESS` (frontend contract address)

2. Create a Supabase table `mining_nonces` with columns:

- `id` uuid primary key (default uuid_generate_v4())
- `user_address` text
- `nonce` integer
- `timestamp` bigint
- `amount` text
- `signature` text
- `issued_by` text

Frontend
--------

Use the React component at `src/components/mining/MiningWidget.tsx`. It expects the user to be authenticated with Supabase (client) and a connected wallet (window.ethereum). The component will request a signed payload from `/api/mine/request` and then call `claim(...)` on-chain.
