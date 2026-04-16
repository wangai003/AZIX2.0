import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useActiveAccount } from 'thirdweb/react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { Ticket, Sparkles, ShieldCheck, ChevronRight, Award, Plus, UserPlus } from 'lucide-react';

interface RaffleEntry {
  address: string;
  amount: number;
  timestamp: number;
}

interface Raffle {
  id: string;
  title: string;
  description: string;
  prize: string;
  entryStake: number;
  endsAt: number;
  status: 'open' | 'drawn';
  winner?: string;
  entries: RaffleEntry[];
  createdAt: number;
  creator: string;
}

const STORAGE_KEY = 'azix-raffles';

const DEFAULT_RAFFLES: Raffle[] = [
  {
    id: 'starter-draw',
    title: 'Launch Prize Draw',
    description: 'Stake 20 AKOFA to enter the first community raffle and win a rare digital reward.',
    prize: 'Mystery NFT Pack',
    entryStake: 20,
    endsAt: Date.now() + 1000 * 60 * 60 * 24,
    status: 'open',
    entries: [],
    createdAt: Date.now(),
    creator: 'system',
  },
];

function readRaffles(): Raffle[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_RAFFLES;
    const parsed = JSON.parse(raw) as Raffle[];
    return Array.isArray(parsed) ? parsed : DEFAULT_RAFFLES;
  } catch {
    return DEFAULT_RAFFLES;
  }
}

function writeRaffles(value: Raffle[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch {
    // ignore write failures
  }
}

function getAkofaBalance(address: string | undefined) {
  if (!address) return 0;
  const raw = localStorage.getItem(`azix-balance-${address.toLowerCase()}`);
  if (!raw) return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function setAkofaBalance(address: string | undefined, nextBalance: number) {
  if (!address) return;
  localStorage.setItem(`azix-balance-${address.toLowerCase()}`, nextBalance.toString());
  window.dispatchEvent(new CustomEvent('azix-balance-updated', {
    detail: { address: address.toLowerCase(), balance: nextBalance }
  }));
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).format(new Date(timestamp));
}

function formatTimeRemaining(endsAt: number) {
  const remaining = Math.max(0, endsAt - Date.now());
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  return `${hours}h ${minutes}m ${seconds}s`;
}

export default function RafflesPage() {
  const activeAccount = useActiveAccount();
  const address = activeAccount?.address?.toLowerCase() ?? null;
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    prize: '',
    entryStake: '10',
    durationHours: '24',
  });

  useEffect(() => {
    setRaffles(readRaffles());
  }, []);

  useEffect(() => {
    if (!address) {
      setBalance(0);
      return;
    }
    setBalance(getAkofaBalance(address));
  }, [address]);

  useEffect(() => {
    const listener = (event: Event) => {
      const custom = event as CustomEvent<{ address: string; balance: number }>;
      if (custom.detail?.address === address) {
        setBalance(custom.detail.balance);
      }
    };
    window.addEventListener('azix-balance-updated', listener as EventListener);
    return () => window.removeEventListener('azix-balance-updated', listener as EventListener);
  }, [address]);

  useEffect(() => {
    writeRaffles(raffles);
  }, [raffles]);

  const openRaffles = useMemo(() => raffles.filter((raffle) => raffle.status === 'open'), [raffles]);

  const updateForm = useCallback((field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const resetMessages = useCallback(() => {
    setError(null);
    setSuccess(null);
  }, []);

  const handleCreateRaffle = useCallback((event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetMessages();

    if (!isAdmin) {
      setError('Only admins can create raffles.');
      return;
    }

    const stake = Number(form.entryStake);
    const duration = Number(form.durationHours);

    if (!form.title.trim() || !form.description.trim() || !form.prize.trim()) {
      setError('Please complete all raffle fields.');
      return;
    }
    if (!Number.isFinite(stake) || stake <= 0) {
      setError('Entry stake must be a positive number.');
      return;
    }
    if (!Number.isFinite(duration) || duration < 1) {
      setError('Duration must be at least 1 hour.');
      return;
    }

    const nextRaffle: Raffle = {
      id: `raffle-${Date.now()}`,
      title: form.title.trim(),
      description: form.description.trim(),
      prize: form.prize.trim(),
      entryStake: stake,
      endsAt: Date.now() + duration * 60 * 60 * 1000,
      status: 'open',
      entries: [],
      createdAt: Date.now(),
      creator: profile?.address?.toLowerCase() ?? 'admin',
    };

    setRaffles((prev) => [nextRaffle, ...prev]);
    setForm({ title: '', description: '', prize: '', entryStake: '10', durationHours: '24' });
    setSuccess('Raffle created successfully. Normal users can now join the draw.');
  }, [form, profile, isAdmin, resetMessages]);

  const handleEnterRaffle = useCallback((raffleId: string) => {
    resetMessages();
    if (!address) {
      setError('Connect your wallet to join raffles.');
      return;
    }

    setRaffles((prev) => {
      return prev.map((raffle) => {
        if (raffle.id !== raffleId) return raffle;
        if (raffle.status !== 'open') return raffle;
        if (raffle.entries.some((entry) => entry.address === address)) {
          setError('You already entered this raffle.');
          return raffle;
        }
        if (balance < raffle.entryStake) {
          setError(`You need at least ${raffle.entryStake} AKOFA to enter.`);
          return raffle;
        }

        const nextBalance = Number((balance - raffle.entryStake).toFixed(6));
        setAkofaBalance(address, nextBalance);
        setBalance(nextBalance);
        setSuccess(`You staked ${raffle.entryStake} AKOFA and joined ${raffle.title}. Good luck!`);

        return {
          ...raffle,
          entries: [
            ...raffle.entries,
            { address, amount: raffle.entryStake, timestamp: Date.now() },
          ],
        };
      });
    });
  }, [address, balance, resetMessages]);

  const handleDrawWinner = useCallback((raffleId: string) => {
    resetMessages();
    if (!isAdmin) {
      setError('Only admins can draw winners.');
      return;
    }

    setRaffles((prev) => {
      const next = prev.map((raffle) => {
        if (raffle.id !== raffleId || raffle.status !== 'open') return raffle;
        if (raffle.entries.length === 0) {
          setError('Cannot draw a winner for a raffle without entries.');
          return raffle;
        }

        const winnerIndex = Math.floor(Math.random() * raffle.entries.length);
        const winner = raffle.entries[winnerIndex];

        setSuccess(`Winner drawn! ${winner.address.slice(0, 6)}…${winner.address.slice(-4)} wins ${raffle.prize}.`);

        return {
          ...raffle,
          status: 'drawn' as const,
          winner: winner.address,
        };
      });
      return next;
    });
  }, [isAdmin, resetMessages]);

  const activeCount = openRaffles.length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
            <Ticket size={18} className="text-orange-500" />
            Raffles Hub
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">Stake AKOFA & join the next draw</h1>
          <p className="mt-3 text-slate-600 max-w-2xl">
            Admins can publish raffles with prizes and entry stakes. Normal users use mined AKOFA tokens to enter and compete for the rewards.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
          <p className="text-sm text-slate-500">Connected wallet</p>
          <p className="mt-2 text-lg font-semibold text-slate-900">{address ? `${address.slice(0, 6)}…${address.slice(-4)}` : 'Not connected'}</p>
          <p className="mt-3 text-sm text-slate-600">AKOFA Balance</p>
          <p className="text-3xl font-bold text-[color:var(--azix-green)]">{balance.toFixed(4)}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {isAdmin && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-bold">Create a new raffle</h2>
              <p className="text-slate-500 text-sm">Set the prize, entry stake, and duration for the next draw.</p>
            </div>
            <Sparkles className="h-8 w-8 text-orange-500" />
          </div>

          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleCreateRaffle}>
            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">Raffle title</span>
              <input
                value={form.title}
                onChange={(event) => updateForm('title', event.target.value)}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                placeholder="Golden ticket giveaway"
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">Prize</span>
              <input
                value={form.prize}
                onChange={(event) => updateForm('prize', event.target.value)}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                placeholder="Rare avatar skin"
              />
            </label>
            <label className="space-y-2 md:col-span-2">
              <span className="text-sm font-semibold text-slate-700">Description</span>
              <textarea
                value={form.description}
                onChange={(event) => updateForm('description', event.target.value)}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 resize-none"
                rows={3}
                placeholder="Add the raffle rules and reward details."
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">Entry stake (AKOFA)</span>
              <input
                value={form.entryStake}
                onChange={(event) => updateForm('entryStake', event.target.value)}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                type="number"
                min={1}
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">Duration (hours)</span>
              <input
                value={form.durationHours}
                onChange={(event) => updateForm('durationHours', event.target.value)}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900"
                type="number"
                min={1}
              />
            </label>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-3xl bg-[color:var(--azix-green)] px-6 py-3 text-sm font-semibold text-slate-900 shadow-lg shadow-[color:var(--azix-green)]/20"
              >
                <Plus size={16} />
                Publish raffle
              </button>
            </div>
          </form>
        </motion.section>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl font-bold">Open raffles</h2>
                <p className="text-slate-500 text-sm">Stake AKOFA to enter the draws and win prizes.</p>
              </div>
              <div className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">{activeCount} open</div>
            </div>

            <div className="space-y-4">
              {openRaffles.length === 0 ? (
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 text-slate-600">
                  There are no raffles available right now. Check back later or ask an admin to create one.
                </div>
              ) : (
                openRaffles.map((raffle) => {
                  const hasEntered = address ? raffle.entries.some((entry) => entry.address === address) : false;
                  const isExpired = raffle.endsAt <= Date.now();
                  return (
                    <motion.article
                      key={raffle.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="text-xl font-semibold">{raffle.title}</h3>
                          <p className="mt-2 text-slate-600">{raffle.description}</p>
                        </div>
                        <div className="rounded-3xl bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm">
                          Stake {raffle.entryStake} AKOFA
                        </div>
                      </div>

                      <div className="mt-5 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-3xl bg-white/80 p-4 border border-slate-200">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Prize</p>
                          <p className="mt-2 text-sm font-semibold text-slate-900">{raffle.prize}</p>
                        </div>
                        <div className="rounded-3xl bg-white/80 p-4 border border-slate-200">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Ends</p>
                          <p className="mt-2 text-sm font-semibold text-slate-900">{formatTimeRemaining(raffle.endsAt)}</p>
                        </div>
                        <div className="rounded-3xl bg-white/80 p-4 border border-slate-200">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Entries</p>
                          <p className="mt-2 text-sm font-semibold text-slate-900">{raffle.entries.length}</p>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-slate-500 text-sm">
                          {hasEntered ? 'You are entered in this raffle.' : 'You can join if you have enough AKOFA.'}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          {isAdmin && raffle.entries.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleDrawWinner(raffle.id)}
                              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                            >
                              <Award size={16} />
                              Draw winner
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleEnterRaffle(raffle.id)}
                            disabled={hasEntered || isExpired || balance < raffle.entryStake || !address}
                            className="inline-flex items-center gap-2 rounded-full bg-[color:var(--azix-green)] px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-green-400 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
                          >
                            <UserPlus size={16} />
                            {hasEntered ? 'Entered' : 'Enter draw'}
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })
              )}
            </div>
          </section>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl font-bold">Recent activity</h2>
                <p className="text-slate-500 text-sm">Track raffle status, winners, and entry counts.</p>
              </div>
              <Sparkles className="h-8 w-8 text-orange-500" />
            </div>

            <div className="space-y-4">
              {raffles.slice(0, 3).map((raffle) => (
                <div key={raffle.id} className="rounded-3xl bg-slate-50 p-4 border border-slate-200">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{raffle.title}</p>
                      <p className="text-sm text-slate-500">{raffle.entries.length} entries • stake {raffle.entryStake} AKOFA</p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span>{raffle.status === 'drawn' ? 'Drawn' : 'Open'}</span>
                      <ChevronRight size={16} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="rounded-3xl bg-orange-500/10 p-3 text-orange-500">
                <Sparkles size={20} />
              </div>
              <div>
                <h2 className="text-lg font-semibold">How raffles work</h2>
                <p className="mt-2 text-slate-600 text-sm leading-relaxed">
                  Normal users stake mined AKOFA to enter live raffles. Each raffle is created by an admin and carries a prize chosen by the team.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3">
              <div className="rounded-3xl bg-slate-50 p-4 text-sm text-slate-700">
                <p className="font-semibold">1. Mine AKOFA</p>
                <p className="text-slate-500">Use the Rewards screen to claim tokens every 24 hours.</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-4 text-sm text-slate-700">
                <p className="font-semibold">2. Enter the draw</p>
                <p className="text-slate-500">Stake the required amount to secure your ticket.</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-4 text-sm text-slate-700">
                <p className="font-semibold">3. Win prizes</p>
                <p className="text-slate-500">Winners are selected by admins after the raffle ends.</p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-3xl bg-slate-100 p-3 text-slate-600">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold">Safe by design</p>
                <p className="text-slate-500 text-sm">Staked AKOFA is deducted from your wallet and tracked in your account so it is reserved for the raffle entry.</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
