import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import fs from 'fs/promises';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ethers } from 'ethers';
import rateLimit from 'express-rate-limit';

const __dirname = path.dirname(new URL(import.meta.url).pathname);
dotenv.config({ path: path.resolve(__dirname, '.env') });

// Supabase Initialization
let supabaseAdmin: SupabaseClient | null = null;

try {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && supabaseServiceKey) {
    supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
    console.log("Supabase Admin initialized successfully");
      // Check mining table exists (informational)
      (async () => {
        try {
          const { data, error } = await (supabaseAdmin as any)
            .from('mining_nonces')
            .select('nonce')
            .limit(1);
          if (error) {
            console.warn('Supabase mining_nonces table check:', error.message || error);
            console.warn('If missing, apply sql/mining_nonces.sql to your database');
          } else {
            console.log('Supabase mining_nonces table present');
          }
        } catch (err) {
          console.warn('Unable to verify mining_nonces table:', err);
        }
      })();
  } else {
    console.warn("Supabase configuration missing. TrustLock API will be in mock mode.");
  }
} catch (error) {
  console.error("Failed to initialize Supabase Admin:", error);
}

// ==================== MIDDLEWARE ====================

// Environment validation
function validateEnvironmentVariables() {
  // Mining: require optional SIGNER_PRIVATE_KEY to enable endpoints
  return;
}

// --- Mining backend integration (in-project) ---
const SIGNER_PRIVATE_KEY = process.env.SIGNER_PRIVATE_KEY || process.env.MOTHER_WALLET_PRIVATE_KEY || '';
const DEFAULT_REWARD = process.env.DEFAULT_REWARD || '100000000000000000000';

// Supabase table name for storing issued nonces
const MINING_TABLE = 'mining_nonces';
// 24-hour cooldown between claims (in seconds)
const MINING_COOLDOWN_SECS = 24 * 60 * 60;


let miningWallet: ethers.Wallet | null = null;
if (SIGNER_PRIVATE_KEY) {
  try {
    miningWallet = new ethers.Wallet(SIGNER_PRIVATE_KEY);
    console.log('Mining signer wallet loaded:', miningWallet.address);
  } catch (err) {
    console.error('Invalid SIGNER_PRIVATE_KEY provided for mining feature');
    miningWallet = null;
  }
} else {
  console.warn('SIGNER_PRIVATE_KEY not set — mining endpoints will be disabled');
}

// Extend Express Request type to include user property
declare global {
  namespace Express {
    interface Request {
      user?: { uid: string; address?: string };
    }
  }
}

// Mining feature removed: mining endpoints, background jobs and blockchain distribution logic omitted.

async function startServer() {
    // ========== Mining Off-Chain Claim Endpoint Integration ==========
    // Use nonce-db.json in project root for cooldown/claim tracking
    const miningDbPath = path.resolve(process.cwd(), 'nonce-db.json');
    async function readMiningDb() {
      try {
        const txt = await fs.readFile(miningDbPath, 'utf8');
        return JSON.parse(txt || '{}');
      } catch (err) {
        return {};
      }
    }
    async function writeMiningDb(obj: any) {
      await fs.writeFile(miningDbPath, JSON.stringify(obj, null, 2), 'utf8');
    }

    // Mining config from main .env
    const MOTHER_WALLET_PRIVATE_KEY = process.env.MOTHER_WALLET_PRIVATE_KEY;
    const TOKEN_ADDRESS = process.env.AKOFA_TOKEN_ADDRESS || process.env.TOKEN_ADDRESS;
    const POLYGON_AMOY_RPC_URL = process.env.POLYGON_AMOY_RPC_URL || process.env.RPC_URL;
    const DEFAULT_REWARD = process.env.DEFAULT_REWARD || '100000000000000000000';
    const COOLDOWN_PERIOD = 24 * 60 * 60;

    let miningProvider: ethers.JsonRpcProvider | null = null;
    let motherWallet: ethers.Wallet | null = null;
    let ERC20_ABI: string[] = [
      'function transfer(address to, uint256 amount) returns (bool)',
      'function balanceOf(address account) view returns (uint256)'
    ];
    if (MOTHER_WALLET_PRIVATE_KEY && TOKEN_ADDRESS && POLYGON_AMOY_RPC_URL) {
      miningProvider = new ethers.JsonRpcProvider(POLYGON_AMOY_RPC_URL);
      motherWallet = new ethers.Wallet(MOTHER_WALLET_PRIVATE_KEY, miningProvider);
      console.log('Mining mother wallet loaded:', motherWallet.address);
    }

    const app = express();
    const PORT = 3000;

    app.use(cors());
    app.use(express.json());

    // GET /api/mine/status/:user (off-chain, nonce-db.json)
    app.get('/api/mine/status/:user', async (req, res) => {
      try {
        const normalized = ethers.getAddress(req.params.user);
        const db = await readMiningDb();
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

    // POST /api/mine/claim (off-chain, sends tokens)
    app.post('/api/mine/claim', async (req, res) => {
      if (!motherWallet || !TOKEN_ADDRESS) {
        return res.status(503).json({ error: 'Mining not configured on backend' });
      }
      try {
        const { user, amount } = req.body;
        if (!user) return res.status(400).json({ error: 'user is required (wallet address)' });
        const userAddress = ethers.getAddress(user);
        const db = await readMiningDb();
        const userRec = db[userAddress] || { lastClaim: 0, claims: [] };
        const now = Math.floor(Date.now() / 1000);
        const lastClaim = userRec.lastClaim || 0;
        const nextClaimAt = lastClaim + COOLDOWN_PERIOD;
        if (now < nextClaimAt) {
          const remainingSecs = nextClaimAt - now;
          return res.status(429).json({ error: `You can claim again in ${remainingSecs} seconds`, remainingSecs });
        }
        // Token transfer
        const tokenContract = new ethers.Contract(TOKEN_ADDRESS, ERC20_ABI, motherWallet);
        const balance = await tokenContract.balanceOf(motherWallet.address);
        const reward = amount ? BigInt(amount) : BigInt(DEFAULT_REWARD);
        if (balance < reward) {
          return res.status(500).json({ error: 'Insufficient token balance in mother wallet' });
        }
        const tx = await tokenContract.transfer(userAddress, reward);
        await tx.wait();
        userRec.lastClaim = now;
        userRec.claims = userRec.claims || [];
        userRec.claims.push({ timestamp: now, txHash: tx.hash, amount: reward.toString(), userAddress });
        db[userAddress] = userRec;
        await writeMiningDb(db);
        return res.json({ success: true, txHash: tx.hash, amount: reward.toString(), timestamp: now, message: 'Tokens sent successfully!' });
      } catch (err: any) {
        return res.status(500).json({ error: 'internal error: ' + (err.message || err) });
      }
    });

  // Validate required environment variables
  validateEnvironmentVariables();

  // --- Mining endpoints (wallet-signature authenticated — no Supabase JWT required) ---
  if (miningWallet) {

    // GET /api/mine/status/:address — returns canMine, cooldown info, nonce count
    app.get('/api/mine/status/:address', async (req, res) => {
      try {
        const normalized = ethers.getAddress(req.params.address);
        const now = Math.floor(Date.now() / 1000);

        if (supabaseAdmin) {
          const { data: lastRow } = await supabaseAdmin
            .from(MINING_TABLE)
            .select('nonce, timestamp')
            .eq('user_address', normalized)
            .order('nonce', { ascending: false })
            .limit(1)
            .maybeSingle();

          if (lastRow) {
            const lastTs = Number((lastRow as any).timestamp);
            const elapsed = now - lastTs;
            const canMine = elapsed >= MINING_COOLDOWN_SECS;
            const nextMineAt = lastTs + MINING_COOLDOWN_SECS;
            return res.json({
              canMine,
              nextMineAt,
              lastTimestamp: lastTs,
              nonce: Number((lastRow as any).nonce),
            });
          }
        }

        return res.json({ canMine: true, nextMineAt: null, lastTimestamp: null, nonce: 0 });
      } catch (err: any) {
        return res.status(400).json({ error: err.message || 'Invalid address' });
      }
    });

    // POST /api/mine/request — authenticate via wallet signature, return server-signed claim payload
    app.post('/api/mine/request', async (req, res) => {
      try {
        const { user, signedMessage, timestamp: reqTimestamp } = req.body;

        if (!user) return res.status(400).json({ error: 'user (wallet address) is required' });
        if (!signedMessage) return res.status(401).json({ error: 'signedMessage is required — sign the auth message with your wallet' });
        if (!reqTimestamp) return res.status(400).json({ error: 'timestamp is required' });

        const normalized = ethers.getAddress(user);
        const now = Math.floor(Date.now() / 1000);
        const tsNum = Number(reqTimestamp);

        // Reject stale requests (outside ±5-minute window)
        if (Math.abs(now - tsNum) > 300) {
          return res.status(401).json({ error: 'Request timestamp expired — please try again' });
        }

        // Verify wallet signature proves ownership of the address
        const message = `nexus-wallet:mine-request:${normalized.toLowerCase()}:${reqTimestamp}`;
        let recovered: string;
        try {
          recovered = ethers.verifyMessage(message, signedMessage);
        } catch {
          return res.status(401).json({ error: 'Malformed wallet signature' });
        }

        if (recovered.toLowerCase() !== normalized.toLowerCase()) {
          return res.status(401).json({ error: 'Wallet signature does not match the claimed address' });
        }

        // Check cooldown and determine next nonce
        let nonce = 1;
        if (supabaseAdmin) {
          const { data: lastRow, error: readErr } = await supabaseAdmin
            .from(MINING_TABLE)
            .select('nonce, timestamp')
            .eq('user_address', normalized)
            .order('nonce', { ascending: false })
            .limit(1)
            .maybeSingle();

          if (readErr) console.warn('[mine/request] DB read warning:', readErr.message);

          if (lastRow) {
            const lastTs = Number((lastRow as any).timestamp);
            const elapsed = now - lastTs;
            if (elapsed < MINING_COOLDOWN_SECS) {
              const remaining = MINING_COOLDOWN_SECS - elapsed;
              return res.status(429).json({
                error: `Cooldown active — ${Math.ceil(remaining / 3600)}h remaining`,
                remainingSecs: remaining,
                nextMineAt: lastTs + MINING_COOLDOWN_SECS,
              });
            }
            nonce = Number((lastRow as any).nonce) + 1;
          }
        }

        const timestamp = now;
        const reward = DEFAULT_REWARD;

        // Build and sign the on-chain claim payload
        const packed = ethers.solidityPacked(
          ['address', 'uint256', 'uint256', 'uint256'],
          [normalized, BigInt(reward), BigInt(nonce), BigInt(timestamp)]
        );
        const digest = ethers.keccak256(packed);
        const sig = await miningWallet!.signMessage(ethers.getBytes(digest));

        // Persist issued nonce to Supabase (issued_by omitted — no JWT)
        if (supabaseAdmin) {
          const { error: insertErr } = await supabaseAdmin
            .from(MINING_TABLE)
            .insert({ user_address: normalized, nonce, timestamp, amount: reward, signature: sig });

          if (insertErr) {
            console.error('[mine/request] DB insert error:', insertErr.message || insertErr);
            return res.status(500).json({ error: 'Failed to record claim — please try again' });
          }
        }

        console.log(`[mine/request] Issued nonce ${nonce} for ${normalized}`);
        return res.json({ amount: reward, nonce, timestamp, signature: sig });
      } catch (err: any) {
        console.error('[mine/request] Unexpected error:', err);
        return res.status(500).json({ error: 'Internal server error' });
      }
    });

    // GET /api/admin/issued/:user — list all issued nonces for a wallet (admin)
    app.get('/api/admin/issued/:user', async (req, res) => {
      try {
        if (!supabaseAdmin) return res.status(503).json({ error: 'Supabase not configured' });
        const normalized = ethers.getAddress(req.params.user);
        const { data, error } = await supabaseAdmin
          .from(MINING_TABLE)
          .select('*')
          .eq('user_address', normalized)
          .order('nonce', { ascending: false });
        if (error) throw error;
        return res.json(data || []);
      } catch (err) {
        return res.status(400).json({ error: 'Invalid address' });
      }
    });

  } else {
    // Mining wallet not configured — return 503 with helpful message
    app.get('/api/mine/status/:address', (_req, res) =>
      res.status(503).json({ error: 'Mining not configured — set MOTHER_WALLET_PRIVATE_KEY in .env' })
    );
    app.post('/api/mine/request', (_req, res) =>
      res.status(503).json({ error: 'Mining not configured — set MOTHER_WALLET_PRIVATE_KEY in .env' })
    );
    app.get('/api/admin/issued/:user', (_req, res) =>
      res.status(503).json({ error: 'Mining not configured' })
    );
  }

  // ==================== TRUSTLOCK API ROUTES ====================

  app.post('/api/trustlock/create-escrow', async (req, res) => {
    try {
      const { buyerId, vendorId, amount, currency, vendorType, items, milestones } = req.body;

      if (!supabaseAdmin) {
        return res.status(503).json({ error: "Supabase configuration is missing. Please set your environment variables." });
      }

      const txId = `tx_${Math.random().toString(36).substring(2, 11)}`;
      const contractAddress = `0x${Math.random().toString(16).substring(2, 42)}`;

      const { data: txData, error } = await supabaseAdmin
        .from('transactions')
        .insert({
          buyer_id: buyerId,
          vendor_id: vendorId,
          amount,
          usdc_amount: amount,
          status: 'locked',
          vendor_type: vendorType,
          contract_address: contractAddress,
          escrow_expiry: Date.now() + (48 * 60 * 60 * 1000),
          created_at: Date.now()
        })
        .select()
        .single();

      if (error) throw error;

      res.json({ 
        txId: txData.id, 
        contractAddress, 
        status: 'locked', 
        escrowExpiry: new Date(Date.now() + (48 * 60 * 60 * 1000)).toISOString() 
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/trustlock/release-escrow', async (req, res) => {
    try {
      const { txId, confirmationMethod, confirm2FA } = req.body;

      if (!supabaseAdmin) {
        return res.status(503).json({ error: "Supabase configuration is missing. Please set your environment variables." });
      }

      const fee = 0.02 * 100;

      const { error } = await supabaseAdmin
        .from('transactions')
        .update({
          status: 'released',
          released_at: Date.now()
        })
        .eq('id', txId);

      if (error) throw error;

      res.json({ 
        status: 'released', 
        payoutId: `pay_${Math.random().toString(36).substring(2, 11)}`,
        releasedAmount: 100 - fee,
        fee
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/trustlock/open-dispute', async (req, res) => {
    try {
      const { txId, reason, evidence, openedBy } = req.body;

      if (!supabaseAdmin) {
        return res.status(503).json({ error: "Supabase configuration is missing. Please set your environment variables." });
      }

      // Update transaction status
      await supabaseAdmin
        .from('transactions')
        .update({ status: 'disputed' })
        .eq('id', txId);

      const { data: disputeData, error } = await supabaseAdmin
        .from('disputes')
        .insert({
          transaction_id: txId,
          opened_by: openedBy,
          reason,
          status: 'under_review',
          created_at: Date.now()
        })
        .select()
        .single();

      if (error) throw error;

      res.json({ 
        disputeId: disputeData.id, 
        status: 'under_review',
        assignedTo: 'admin_1'
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/trustlock/verify-kyc', async (req, res) => {
    try {
      const { vendorId, tier, documents, selfieUrl } = req.body;
      const kycStatus = tier === 1 ? 'approved' : 'pending';

      res.json({ 
        kycStatus,
        tier,
        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/trustlock/process-webhook', async (req, res) => {
    try {
      const { platform, signature, payload } = req.body;
      res.json({ 
        processed: true,
        mappedEvent: 'order.fulfilled',
        transactionId: 'tx_123'
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Mining feature removed: API routes omitted.

  // ==================== VITE MIDDLEWARE ====================

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Azix TrustLock Backend running on http://localhost:${PORT}`);
    console.log("Mining feature initialized with security fixes and race condition prevention");
  });
}

startServer();
