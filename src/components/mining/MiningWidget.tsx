import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ConnectButton, useActiveAccount } from 'thirdweb/react';
import { client, wallets } from '../../thirdwebClient';

// ─── Constants ────────────────────────────────────────────────────────────────
const COOLDOWN_SECS = 24 * 60 * 60; // 24 h

type MineStatus = 'idle' | 'claiming' | 'success' | 'cooldown' | 'error';

interface ClaimRecord {
  id: string;
  ts: number;
  amount?: string;
  txHash?: string;
  status: 'success' | 'failed';
  error?: string;
}

interface StatusInfo {
  canMine: boolean;
  nextMineAt: number | null;
  lastTimestamp: number | null;
  nonce: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtAmount(raw: string | undefined): string {
  if (!raw) return '—';
  try { return (Number(BigInt(raw)) / 1e18).toFixed(2); } catch { return '?'; }
}
function getAkofaBalance(address: string | null) {
  if (!address) return 0;
  const raw = localStorage.getItem(`azix-balance-${address.toLowerCase()}`);
  if (!raw) return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function setAkofaBalance(address: string | null, nextBalance: number) {
  if (!address) return;
  localStorage.setItem(`azix-balance-${address.toLowerCase()}`, nextBalance.toString());
  window.dispatchEvent(new CustomEvent('azix-balance-updated', {
    detail: { address: address.toLowerCase(), balance: nextBalance }
  }));
}
function fmtCountdown(secs: number): string {
  if (secs <= 0) return '00:00:00';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function fmtAddress(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function MiningWidget() {
  const activeAccount = useActiveAccount();

  const address = activeAccount?.address ?? null;

  const [mineStatus, setMineStatus] = useState<MineStatus>('idle');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [txHash, setTxHash] = useState<string | null>(null);
  const [statusInfo, setStatusInfo] = useState<StatusInfo | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [claimHistory, setClaimHistory] = useState<ClaimRecord[]>([]);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Poll mining status from server ─────────────────────────────────────────
  const fetchStatus = useCallback(async (addr: string) => {
    try {
      const r = await fetch(`/api/mine/status/${addr}`);
      if (!r.ok) return;
      const data: StatusInfo = await r.json();
      setStatusInfo(data);
      if (!data.canMine && data.nextMineAt) {
        const remaining = data.nextMineAt - Math.floor(Date.now() / 1000);
        setCountdown(Math.max(0, remaining));
        setMineStatus('cooldown');
      } else {
        setMineStatus((prev) => (prev === 'cooldown' ? 'idle' : prev));
        setCountdown(0);
      }
    } catch {
      // silently ignore — server may not be up yet
    }
  }, []);

  useEffect(() => {
    if (!address) {
      setStatusInfo(null);
      setCountdown(0);
      setClaimHistory([]);
      return;
    }
    fetchStatus(address);
    try {
      const stored = localStorage.getItem(`azix-claims-${address.toLowerCase()}`);
      if (stored) setClaimHistory(JSON.parse(stored));
    } catch { /* ignore */ }
  }, [address, fetchStatus]);

  // ── Persist & add claim records ────────────────────────────────────────────
  const addClaimRecord = useCallback((record: ClaimRecord) => {
    setClaimHistory((prev) => {
      const next = [record, ...prev].slice(0, 20);
      if (address) {
        try { localStorage.setItem(`azix-claims-${address.toLowerCase()}`, JSON.stringify(next)); }
        catch { /* ignore */ }
      }
      return next;
    });
  }, [address]);

  // ── Live countdown ticker ───────────────────────────────────────────────────
  useEffect(() => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    if (countdown <= 0) return;

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current!);
          setMineStatus('idle');
          setStatusMsg('');
          if (address) fetchStatus(address);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [countdown, address, fetchStatus]);

  // ── Main mine handler (off-chain) ──────────────────────────────────────────
  async function handleMine() {
    if (!address) {
      setStatusMsg('Connect your wallet first');
      return;
    }

    setTxHash(null);
    setStatusMsg('');

    try {
      // Send off-chain claim request
      setMineStatus('claiming');
      setStatusMsg('Processing your claim on backend…');

      const resp = await fetch('/api/mine/claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ user: address }),
      });

      if (!resp.ok) {
        const errBody = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
        if (resp.status === 429 && errBody.remainingSecs) {
          setCountdown(errBody.remainingSecs);
          setMineStatus('cooldown');
          setStatusMsg(errBody.error);
          return;
        }
        throw new Error(errBody.error || `Server error ${resp.status}`);
      }

      const payload = await resp.json();
      
      setTxHash(payload.txHash);
      setMineStatus('success');
      setStatusMsg('Tokens received! Cooldown started (24h).');
      addClaimRecord({
        id: payload.txHash,
        ts: payload.timestamp,
        amount: payload.amount,
        txHash: payload.txHash,
        status: 'success',
      });

      const minedAmount = Number((Number(BigInt(payload.amount)) / 1e18).toFixed(6));
      const currentBalance = getAkofaBalance(address);
      const nextBalance = Number((currentBalance + minedAmount).toFixed(6));
      setAkofaBalance(address, nextBalance);

      // Refresh status after success
      setTimeout(() => { fetchStatus(address); }, 2000);
    } catch (err: any) {
      setMineStatus('error');
      setStatusMsg(err.message || 'Something went wrong');
      addClaimRecord({
        id: `fail-${Date.now()}`,
        ts: Math.floor(Date.now() / 1000),
        status: 'failed',
        error: err.message || 'Unknown error',
      });
    }
  }

  // ── Derived UI values ──────────────────────────────────────────────────────
  const isConnected = !!address;
  const isBusy = mineStatus === 'claiming';
  const onCooldown = mineStatus === 'cooldown';

  const progressPct =
    onCooldown && countdown > 0
      ? Math.round(((COOLDOWN_SECS - countdown) / COOLDOWN_SECS) * 100)
      : 0;

  const badgeColor = onCooldown
    ? 'bg-yellow-500/10 text-yellow-300 border-yellow-400/20'
    : isConnected
    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-400/20'
    : 'bg-zinc-500/10 text-slate-600 border-zinc-600/20';

  const badgeLabel = onCooldown ? 'Cooldown' : isConnected ? 'Connected' : 'Disconnected';

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#0B1020] via-[#0C1226] to-[#101A3D] border border-blue-900/40 shadow-2xl shadow-blue-900/20 p-6 md:p-8 text-slate-900 select-none">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-2xl md:text-3xl font-bold tracking-tight">⛏ Mining Rewards</h3>
          <p className="text-sm text-blue-200/60 mt-1">Claim AKOFA tokens — once every 24 hours</p>
        </div>
        <span className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border ${badgeColor}`}>
          {badgeLabel}
        </span>
      </div>

      {/* Info cards */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
          <p className="text-xs text-blue-200/60 mb-1">Wallet</p>
          <p className="text-sm font-mono truncate">{address ? fmtAddress(address) : '—'}</p>
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
          <p className="text-xs text-blue-200/60 mb-1">Total claims</p>
          <p className="text-sm font-semibold">{statusInfo ? statusInfo.nonce : '—'}</p>
        </div>
      </div>

      {/* Cooldown progress */}
      {onCooldown && countdown > 0 && (
        <div className="mt-5 rounded-2xl bg-yellow-500/5 border border-yellow-400/20 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-yellow-300/80">Next claim in</span>
            <span className="text-lg font-mono font-semibold text-yellow-300">
              {fmtCountdown(countdown)}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/10">
            <div
              className="h-1.5 rounded-full bg-yellow-400 transition-all duration-1000"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Status message */}
      {statusMsg && (
        <div
          className={`mt-4 px-4 py-3 rounded-xl text-sm flex items-center gap-3 ${
            mineStatus === 'error'
              ? 'bg-red-500/10 text-red-300 border border-red-500/20'
              : mineStatus === 'success'
              ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
              : 'bg-blue-500/10 text-blue-200 border border-blue-400/20'
          }`}
        >
          {mineStatus === 'success' && <span className="text-xl shrink-0">✅</span>}
          {mineStatus === 'error' && <span className="text-xl shrink-0">❌</span>}
          {mineStatus === 'claiming' && <span className="inline-block w-4 h-4 border-2 border-blue-300/30 border-t-blue-300 rounded-full animate-spin" />}
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Tx hash */}
      {txHash && (
        <a
          href={`https://amoy.polygonscan.com/tx/${txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 block text-xs font-mono text-emerald-400/80 hover:text-emerald-300 truncate"
        >
          Tx: {txHash}
        </a>
      )}

      {/* Action area */}
      <div className="mt-6">
        {!isConnected ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-blue-200/60">Connect your wallet to start mining</p>
            <ConnectButton client={client} wallets={wallets} theme="dark" />
          </div>
        ) : (
          <button
            onClick={handleMine}
            disabled={isBusy || onCooldown}
            className={`w-full py-3 px-6 rounded-2xl font-semibold text-sm transition-all duration-200
              ${
                onCooldown
                  ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-400/30 cursor-not-allowed'
                  : isBusy
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-900 shadow-lg shadow-emerald-500/30 active:scale-[0.98]'
              }`}
          >
            {isBusy ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Processing claim…
              </span>
            ) : onCooldown ? (
              `Cooldown — ${fmtCountdown(countdown)}`
            ) : (
              '⛏ Start Mining'
            )}
          </button>
        )}
      </div>

      {/* Recent Claims */}
      {claimHistory.length > 0 && (
        <div className="mt-6">
          <p className="text-xs text-blue-200/50 mb-3 font-semibold uppercase tracking-widest">Recent Claims</p>
          <div className="space-y-2">
            {claimHistory.slice(0, 5).map((rec) => (
              <div
                key={rec.id}
                className={`flex items-center justify-between rounded-xl px-4 py-3 border text-xs ${
                  rec.status === 'success'
                    ? 'bg-emerald-500/5 border-emerald-400/20'
                    : 'bg-red-500/5 border-red-500/20'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0">{rec.status === 'success' ? '✅' : '❌'}</span>
                  <div className="min-w-0">
                    <p className={rec.status === 'success' ? 'text-emerald-300 font-semibold' : 'text-red-300 font-semibold'}>
                      {rec.status === 'success' ? `+${fmtAmount(rec.amount)} AKOFA credited` : 'Claim failed'}
                    </p>
                    {rec.status === 'failed' && rec.error && (
                      <p className="text-red-400/60 truncate max-w-[200px] mt-0.5">{rec.error}</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0 ml-3">
                  <span className="text-blue-200/40">{new Date(rec.ts * 1000).toLocaleString()}</span>
                  {rec.txHash && (
                    <a
                      href={`https://amoy.polygonscan.com/tx/${rec.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400/70 hover:text-emerald-300 font-mono"
                    >
                      {rec.txHash.slice(0, 8)}…
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="mt-4 text-xs text-blue-200/40 text-center">
        Off-chain mechanism: tokens sent instantly from mother wallet after claim.
      </p>
    </div>
  );
}
