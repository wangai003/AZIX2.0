import express from 'express';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import fs from 'fs/promises';
import path from 'path';
import { ethers } from 'ethers';

// Load .env relative to this script file so the service works regardless of cwd
const __dirname = path.dirname(new URL(import.meta.url).pathname);
dotenv.config({ path: path.resolve(__dirname, '.env') });

const PORT = process.env.PORT || 4001;
const SIGNER_PRIVATE_KEY = process.env.SIGNER_PRIVATE_KEY;
const RPC_URL = process.env.RPC_URL;
const MOTHER_WALLET_PRIVATE_KEY = process.env.MOTHER_WALLET_PRIVATE_KEY;
const TOKEN_ADDRESS = process.env.TOKEN_ADDRESS;
const DEFAULT_REWARD = process.env.DEFAULT_REWARD || '100000000000000000000';
const COOLDOWN_PERIOD = 24 * 60 * 60; // 24 hours in seconds

if (!SIGNER_PRIVATE_KEY) {
  console.error('SIGNER_PRIVATE_KEY not set. Copy services/mining-backend/.env.example to services/mining-backend/.env and set it.');
  process.exit(1);
}

if (!MOTHER_WALLET_PRIVATE_KEY) {
  console.error('MOTHER_WALLET_PRIVATE_KEY not set in .env - required for off-chain token transfers.');
  process.exit(1);
}

if (!RPC_URL) {
  console.error('RPC_URL not set in .env - required for blockchain transactions.');
  process.exit(1);
}

if (!TOKEN_ADDRESS) {
  console.error('TOKEN_ADDRESS not set in .env - required for token transfers.');
  process.exit(1);
}

const dbPath = path.resolve(process.cwd(), 'services/mining-backend/nonce-db.json');

async function readDb() {
  try {
    const txt = await fs.readFile(dbPath, 'utf8');
    return JSON.parse(txt || '{}');
  } catch (err) {
    return {};
  }
}

async function writeDb(obj) {
  await fs.writeFile(dbPath, JSON.stringify(obj, null, 2), 'utf8');
}

// Setup providers and signers
const provider = new ethers.JsonRpcProvider(RPC_URL);
const signerWallet = new ethers.Wallet(SIGNER_PRIVATE_KEY);
const motherWallet = new ethers.Wallet(MOTHER_WALLET_PRIVATE_KEY, provider);

// ERC20 ABI for transfer
const ERC20_ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
  'function balanceOf(address account) returns (uint256)'
];

const app = express();
app.use(express.json());

app.use(rateLimit({ windowMs: 60_000, max: 30 }));

// Health
app.get('/health', (_req, res) => res.json({ ok: true }));

// Get user's mining status (cooldown check)
app.get('/api/mine/status/:user', async (req, res) => {
  try {
    const normalized = ethers.getAddress(req.params.user);
    const db = await readDb();
    const userRec = db[normalized] || { lastClaim: 0, claims: [] };
    
    const now = Math.floor(Date.now() / 1000);
    const lastClaim = userRec.lastClaim || 0;
    const nextClaimAt = lastClaim + COOLDOWN_PERIOD;
    const canMine = now >= nextClaimAt;
    
    return res.json({
      canMine,
      nextMineAt: canMine ? null : nextClaimAt,
      lastTimestamp: lastClaim || null,
      nonce: (userRec.claims || []).length
    });
  } catch (err) {
    return res.status(400).json({ error: 'invalid address' });
  }
});

// Process claim - sends tokens from mother wallet to user
app.post('/api/mine/claim', async (req, res) => {
  try {
    const { user, amount } = req.body;
    if (!user) return res.status(400).json({ error: 'user is required (wallet address)' });
    
    const userAddress = ethers.getAddress(user);
    const db = await readDb();
    const userRec = db[userAddress] || { lastClaim: 0, claims: [] };
    
    const now = Math.floor(Date.now() / 1000);
    const lastClaim = userRec.lastClaim || 0;
    const nextClaimAt = lastClaim + COOLDOWN_PERIOD;
    
    // Check cooldown
    if (now < nextClaimAt) {
      const remainingSecs = nextClaimAt - now;
      return res.status(429).json({ 
        error: `You can claim again in ${remainingSecs} seconds`,
        remainingSecs 
      });
    }
    
    try {
      // Initialize token contract
      const tokenContract = new ethers.Contract(TOKEN_ADDRESS, ERC20_ABI, motherWallet);
      
      // Check mother wallet balance
      const balance = await tokenContract.balanceOf(motherWallet.address);
      const reward = amount ? BigInt(amount) : BigInt(DEFAULT_REWARD);
      
      if (balance < reward) {
        console.error(`Insufficient balance. Have: ${balance.toString()}, Need: ${reward.toString()}`);
        return res.status(500).json({ error: 'Insufficient token balance in mother wallet' });
      }
      
      // Send tokens from mother wallet to user
      const tx = await tokenContract.transfer(userAddress, reward);
      await tx.wait(); // Wait for transaction to be mined
      
      // Update database with claim record
      userRec.lastClaim = now;
      userRec.claims = userRec.claims || [];
      userRec.claims.push({
        timestamp: now,
        txHash: tx.hash,
        amount: reward.toString(),
        userAddress
      });
      db[userAddress] = userRec;
      await writeDb(db);
      
      // Return transaction details
      return res.json({
        success: true,
        txHash: tx.hash,
        amount: reward.toString(),
        timestamp: now,
        message: 'Tokens sent successfully!'
      });
    } catch (err) {
      console.error('Token transfer error:', err);
      if (err.message.includes('insufficient')) {
        return res.status(400).json({ error: 'Transaction failed: ' + err.message });
      }
      throw err;
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal error: ' + err.message });
  }
});

// Legacy: Request a signed claim payload (for compatibility, but not used in off-chain flow)
app.post('/api/mine/request', async (req, res) => {
  try {
    const { user, amount } = req.body;
    if (!user) return res.status(400).json({ error: 'user is required (wallet address)' });

    const normalized = ethers.getAddress(user);
    const db = await readDb();

    // simple per-user rate limit in DB (you can expand with real quotas)
    const userRec = db[normalized] || { lastIssued: 0, issued: [] };
    const now = Math.floor(Date.now() / 1000);

    // Generate nonce
    const nonce = (userRec.lastIssued || 0) + 1;
    const timestamp = now;
    const reward = amount ? String(amount) : DEFAULT_REWARD;

    // Create packed message hash to match contract: keccak256(abi.encodePacked(user, amount, nonce, timestamp))
    const packed = ethers.solidityPacked(['address', 'uint256', 'uint256', 'uint256'], [normalized, BigInt(reward), BigInt(nonce), BigInt(timestamp)]);
    const digest = ethers.keccak256(packed);

    // Sign the digest as an Ethereum signed message (prefix applied by signMessage)
    const sig = await signerWallet.signMessage(ethers.getBytes(digest));

    // Persist issuance
    userRec.lastIssued = nonce;
    userRec.issued = userRec.issued || [];
    userRec.issued.push({ nonce, timestamp, amount: reward, signature: sig });
    db[normalized] = userRec;
    await writeDb(db);

    return res.json({ amount: reward, nonce, timestamp, signature: sig });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal' });
  }
});

app.listen(PORT, () => {
  console.log(`Mining backend listening on http://localhost:${PORT}`);
});
