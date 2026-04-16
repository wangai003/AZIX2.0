Mining Backend (Off-Chain Rewards)
====================================

This service manages off-chain mining rewards distribution. When a user claims tokens:

1. The backend receives the claim request
2. Checks if 24-hour cooldown has elapsed
3. If allowed, sends tokens directly from the "mother wallet" to the user
4. Records the claim and cooldown in the database
5. Tokens are received immediately by the user (no on-chain waiting)

New Flow
--------

**Before (On-Chain):**
- User → Sign message → Request payload → On-chain transaction → Tokens transferred by contract → Long wait

**Now (Off-Chain):**
- User → Request claim → Backend checks cooldown → Tokens sent immediately from mother wallet → Cooldown starts

Setup
-----

1. Copy `.env.example` to `.env` and set all required variables:
   - `SIGNER_PRIVATE_KEY` - signer for legacy endpoints
   - `RPC_URL` - blockchain RPC (e.g., Polygon Amoy)
   - `MOTHER_WALLET_PRIVATE_KEY` - wallet that sends tokens (must have balance)
   - `TOKEN_ADDRESS` - ERC20 token contract address
   - `DEFAULT_REWARD` - amount in wei (default: 100 tokens)

2. Ensure the mother wallet has sufficient token balance

3. Run the service from repo root:
```bash
node services/mining-backend/server.js
```

API Endpoints
=============

### POST /api/mine/claim
**Process a mining claim and send tokens**

Request body:
```json
{
  "user": "0x..."  // User's wallet address
}
```

Response (success):
```json
{
  "success": true,
  "txHash": "0x...",
  "amount": "100000000000000000000",
  "timestamp": 1718400000,
  "message": "Tokens sent successfully!"
}
```

Response (cooldown):
```json
{
  "error": "You can claim again in 86400 seconds",
  "remainingSecs": 86400
}
```

### GET /api/mine/status/:user
**Check user's cooldown status**

Response:
```json
{
  "canMine": true,
  "nextMineAt": null,
  "lastTimestamp": 1718313600,
  "nonce": 5
}
```

### POST /api/mine/request (Legacy)
**Legacy endpoint - returns signed payload (for testing/compatibility)**

Request body:
```json
{
  "user": "0x...",
  "amount": "100000000000000000000"
}
```

Response:
```json
{
  "amount": "100000000000000000000",
  "nonce": 1,
  "timestamp": 1718400000,
  "signature": "0x..."
}
```

Database Schema
===============

Stored in `nonce-db.json`:

```json
{
  "0xUserAddress": {
    "lastClaim": 1718400000,
    "claims": [
      {
        "timestamp": 1718400000,
        "txHash": "0x...",
        "amount": "100000000000000000000",
        "userAddress": "0x..."
      }
    ]
  }
}
```

Production Considerations
=========================

- **Private Key Security:** Use KMS/Vault instead of .env files
- **Database:** Replace JSON file with proper database (MongoDB, PostgreSQL, etc.)
- **Rate Limiting:** Implement per-user rate limits
- **Monitoring:** Add logging for all claim attempts
- **Authorization:** Add API key or signature verification
- **Wallet Management:** Use hardware wallet or multi-sig for mother wallet
- **Token Balance:** Monitor and alert when balance is low

