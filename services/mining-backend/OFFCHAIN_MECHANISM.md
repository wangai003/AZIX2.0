# Off-Chain Mining Rewards Mechanism

## Overview

The mining rewards system has been transitioned from an on-chain smart contract mechanism to an off-chain backend service. This provides faster, cheaper, and more reliable token distribution.

## Architecture

### System Components

```
User (Frontend)
    ↓ (Click "Mine")
MiningWidget (React Component)
    ↓ (POST /api/mine/claim)
Mining Backend Service
    ├→ Check cooldown in database
    ├→ Send tokens from mother wallet
    ├→ Record claim in database
    └→ Return transaction hash
    ↓ (txHash)
User receives tokens immediately
    ↓ (after 24 hours)
User can claim again
```

## Flow Explanation

### Step 1: User Initiates Claim
The user clicks the "⛏ Start Mining" button in the frontend (MiningWidget component).

**Frontend Action:**
```typescript
// MiningWidget.tsx - handleMine()
const resp = await fetch('/api/mine/claim', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ user: address }),
});
```

### Step 2: Backend Receives Request
The backend server receives the claim request with the user's wallet address.

**Backend Handler:**
```
POST /api/mine/claim
{
  "user": "0xUserWalletAddress"
}
```

### Step 3: Cooldown Check
The backend checks if 24 hours have elapsed since the user's last claim.

**Database Lookup:**
```json
{
  "0xUserAddress": {
    "lastClaim": 1718313600,  // Unix timestamp
    "claims": [...]
  }
}
```

**Decision Logic:**
- If `now < lastClaim + 86400`: Reject with 429 (Too Many Requests)
- If `now >= lastClaim + 86400`: Proceed to transfer

### Step 4: Token Transfer
If eligible, the backend:
1. Connects to the blockchain via RPC
2. Uses the mother wallet to call the token's `transfer()` function
3. Sends tokens directly to user's wallet address

**Mother Wallet Transaction:**
```solidity
// On the blockchain
token.transfer(userAddress, rewardAmount)
// This is a real blockchain transaction with gas cost
```

**Response:**
```json
{
  "success": true,
  "txHash": "0x...",
  "amount": "100000000000000000000",
  "timestamp": 1718400000
}
```

### Step 5: Cooldown Recorded
The backend updates the database to record:
- The claim timestamp
- The transaction hash
- The amount transferred
- The transaction is mined

**Updated Database Entry:**
```json
{
  "0xUserAddress": {
    "lastClaim": 1718400000,  // NOW
    "claims": [
      {
        "timestamp": 1718400000,
        "txHash": "0xTransactionHash",
        "amount": "100000000000000000000",
        "userAddress": "0xUserAddress"
      }
    ]
  }
}
```

### Step 6: User Receives Tokens
The user's wallet now has the tokens. The frontend shows:
- ✅ Success message
- Transaction hash (link to block explorer)
- Cooldown countdown (shows when next claim is available)

### Step 7: Cooldown Period
For the next 24 hours:
- User cannot claim again
- Frontend shows countdown timer
- Button is disabled with "Cooldown" badge
- After 24 hours, countdown ends and user can claim again

## Security Features

### 1. Cooldown Enforcement
- Database-backed cooldown prevents spam
- 24-hour minimum between claims
- Checked on every claim request

### 2. Address Validation
- User address is normalized with `ethers.getAddress()`
- Invalid addresses are rejected immediately
- Checksummed for consistency

### 3. Rate Limiting
- Express rate limiter (30 requests/minute by default)
- Per-endpoint rate limiting
- Protects against DoS

### 4. Transaction Integrity
- Backend waits for blockchain confirmation
- Transaction hash returned only after mining
- Database updated after successful transfer

### 5. Mother Wallet Security
- Private key should be in secure storage (KMS, Vault)
- Should NOT be exposed in code or .env files
- Consider hardware wallet or multi-sig setup
- Monitor wallet balance and transactions

## Advantages vs On-Chain

| Aspect | On-Chain (Old) | Off-Chain (New) |
|--------|---------------|-----------------|
| **Speed** | 12-30 sec per block | Immediate (instant) |
| **Cost** | Gas fees (~$1-5) | Backend costs only |
| **UX** | Wait for transaction | Instant confirmation |
| **Cooldown** | Smart contract state | Database record |
| **Failed Claims** | Wasted gas | No cost to user |
| **Flexibility** | Hard to change logic | Easily configurable |
| **Scalability** | Limited by gas | Unlimited scaling |

## Configuration

### Required Environment Variables

```bash
# Blockchain connection
RPC_URL=https://polygon-amoy.infura.io/v3/YOUR_PROJECT_ID

# Mother wallet (distributes tokens)
MOTHER_WALLET_PRIVATE_KEY=0x...

# Token contract
TOKEN_ADDRESS=0x...

# Reward configuration
DEFAULT_REWARD=100000000000000000000  # 100 tokens (18 decimals)
```

### Optional Environment Variables

```bash
PORT=4001
SIGNER_PRIVATE_KEY=0x...  # For legacy endpoints only
```

## Monitoring & Debugging

### Check User Status
```bash
curl http://localhost:4001/api/mine/status/0xUserAddress
```

Response:
```json
{
  "canMine": true,
  "nextMineAt": null,
  "lastTimestamp": null,
  "nonce": 0
}
```

### View Database
```bash
cat services/mining-backend/nonce-db.json | jq '.'
```

### Check Mother Wallet Balance
Monitor the mother wallet address on block explorer to ensure sufficient token balance.

## Error Handling

### HTTP Response Codes

| Status | Meaning | Example |
|--------|---------|---------|
| 200 | Success | Tokens sent |
| 400 | Bad request | Invalid address |
| 429 | Rate limited | Cooldown active |
| 500 | Server error | RPC failed, insufficient balance |

### Common Errors

**"Insufficient token balance in mother wallet"**
- Mother wallet doesn't have enough tokens
- Refill the mother wallet with more tokens

**"Cooldown period not elapsed"**
- User claimed too recently
- Check `nextMineAt` in status response
- User must wait 24 hours

**"Invalid address"**
- User address is malformed
- Make sure address is checksummed (0x...)

## Migration from On-Chain

### Before Migration
1. Users claimed via on-chain smart contract
2. Contract held all tokens
3. Signature verification on-chain
4. High gas costs and delays

### After Migration
1. Backend processes claims
2. Mother wallet holds tokens
3. Database tracks cooldowns
4. Instant token delivery

### Smart Contract Status
The `MiningRewards` contract is now deprecated:
- `claim()` function reverts with message
- Directs users to use off-chain mechanism
- Contract can be kept for reference or archival

## Future Improvements

1. **Tiered Rewards**
   - Different rewards based on user activity/status
   - Configurable in database

2. **Batch Processing**
   - Queue claims and process in batches
   - Reduce number of transactions

3. **Advanced Rate Limiting**
   - Per-IP, per-wallet, global limits
   - Track and prevent abuse patterns

4. **Analytics**
   - Track claim patterns
   - User retention and engagement metrics
   - Revenue/cost analysis

5. **Multi-Token Support**
   - Support multiple tokens in backend
   - Different tokens for different users

6. **Voting/Governance**
   - Let users vote on cooldown period
   - Reward amount adjustments
   - Token selection

## Troubleshooting

### Issue: Tokens not received after claim
1. Check transaction hash on block explorer
2. Verify mother wallet has sufficient balance
3. Check RPC connectivity
4. Review backend logs for errors

### Issue: "Cooldown period not elapsed" error
1. Check user's last claim timestamp
2. Calculate when 24 hours from last claim will be
3. Show user countdown timer

### Issue: Backend won't start
1. Verify all .env variables are set
2. Check RPC URL is accessible
3. Verify mother wallet private key is valid
4. Ensure `TOKEN_ADDRESS` is correct

### Issue: High transaction failures
1. Check mother wallet has ETH for gas
2. Verify gas price settings
3. Check network congestion
4. Review RPC logs for errors
