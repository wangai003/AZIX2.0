import React, { useState, useEffect } from 'react';
import { useActiveAccount, useWalletBalance, ConnectButton } from "thirdweb/react";
import { ethereum } from "thirdweb/chains";
import { client, wallets } from '../thirdwebClient';
import { Wallet, ArrowUpRight, ArrowDownLeft, Plus, ShieldCheck, Zap, ChevronDown, Globe, History, CreditCard, RefreshCw, Loader2, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { STABLECOINS, SUPPORTED_CHAINS } from '../constants';
import { Link } from 'react-router-dom';
import { getUserCurrency, formatCurrency, formatDate, CurrencyInfo } from '../services/currencyService';
import { getTokenPrice } from '../services/priceService';
import { fetchAllHistory, formatTxValue } from '../services/transactionService';
import { useAuth } from '../context/AuthContext';
import { AdminRoles } from '../components/admin/AdminRoles';
import { AccountSettings } from '../components/account/AccountSettings';

export default function Dashboard() {
  const account = useActiveAccount();
  const { profile, loading: authLoading, user } = useAuth();
  const [showAdmin, setShowAdmin] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [selectedChain, setSelectedChain] = useState(SUPPORTED_CHAINS[0]);
  const [isNetworkMenuOpen, setIsNetworkMenuOpen] = useState(false);
  const [currency, setCurrency] = useState<CurrencyInfo | null>(null);
  const [tokenPrice, setTokenPrice] = useState<number>(2500);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [isActivityLoading, setIsActivityLoading] = useState(true);

  const { data: nativeBalance, isLoading: isNativeLoading, refetch: refetchNative } = useWalletBalance({
    client,
    chain: selectedChain,
    address: account?.address,
  });

  const [totalBalanceUsd, setTotalBalanceUsd] = useState(0);

  useEffect(() => {
    const calculateTotal = async () => {
      let total = parseFloat(nativeBalance?.displayValue || "0") * tokenPrice;
      setTotalBalanceUsd(total);
    };
    calculateTotal();
  }, [nativeBalance, tokenPrice, selectedChain]);

  useEffect(() => {
    if (!account) return;
    const loadRecentActivity = async () => {
      setIsActivityLoading(true);
      try {
        const history = await fetchAllHistory(account.address, SUPPORTED_CHAINS);
        setRecentActivity(history.slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setIsActivityLoading(false);
      }
    };
    loadRecentActivity();
  }, [account]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetchNative();
    const price = await getTokenPrice(selectedChain.name.toLowerCase());
    setTokenPrice(price);
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  if (!account) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6">
        <div className="p-6 rounded-full bg-white border border-slate-200">
          <ShieldCheck size={48} className="text-slate-500" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">Connect your wallet</h2>
          <p className="text-slate-600 max-w-xs">Please connect your wallet to view your assets and manage your crypto.</p>
        </div>
        <div className="flex justify-center">
          <ConnectButton
            client={client}
            wallets={wallets}
            theme="dark"
            connectButton={{
              className: "!bg-[color:var(--azix-green)] hover:!bg-[color:var(--azix-green-dark)] !text-white !rounded-xl !px-8 !py-3 !font-bold",
              label: "Connect Wallet"
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {profile?.photo_url ? (
            <img 
              src={profile.photo_url} 
              alt={profile.display_name} 
              className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-200 shadow-lg"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-white border-2 border-slate-200 flex items-center justify-center text-slate-500 shadow-lg">
              <User size={32} />
            </div>
          )}
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {profile?.display_name || `User ${account.address.slice(0, 6)}`}
            </h1>
            <p className="text-slate-600 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {account.address.slice(0, 6)}...{account.address.slice(-4)}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button onClick={() => setShowAccount(s => !s)} className="px-3 py-2 bg-slate-50 rounded-xl text-sm text-slate-900">
            Account
          </button>
          {user?.role === 'admin' && (
            <button onClick={() => setShowAdmin(s => !s)} className="px-3 py-2 bg-slate-50 rounded-xl text-sm text-slate-900">
              Admin
            </button>
          )}
          <button 
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={cn(
              "p-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition-all text-slate-600 hover:text-slate-900",
              isRefreshing && "animate-spin"
            )}
          >
            <RefreshCw size={18} />
          </button>
          
          <div className="relative">
            <button 
              onClick={() => setIsNetworkMenuOpen(!isNetworkMenuOpen)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition-all"
            >
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-sm font-medium">{selectedChain.name}</span>
            <ChevronDown size={16} className={cn("text-slate-500 transition-transform", isNetworkMenuOpen && "rotate-180")} />
          </button>

          <AnimatePresence>
            {isNetworkMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsNetworkMenuOpen(false)} 
                />
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden"
                >
                  <div className="p-2 space-y-1">
                    {SUPPORTED_CHAINS.map((chain) => (
                      <button
                        key={chain.id}
                        onClick={() => {
                          setSelectedChain(chain);
                          setIsNetworkMenuOpen(false);
                        }}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors",
                          selectedChain.id === chain.id 
                            ? "bg-[color:var(--azix-green)] text-slate-900" 
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        )}
                      >
                        <Globe size={16} />
                        {chain.name}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>

      {showAccount && (
        <div className="mt-6">
          <AccountSettings />
        </div>
      )}

      {showAdmin && user?.role === 'admin' && (
        <div className="mt-6">
          <AdminRoles />
        </div>
      )}

      {/* Main Balance Card */}
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative overflow-hidden rounded-[2.5rem] bg-[linear-gradient(145deg,#0a0a0c_0%,#111116_100%)] p-8 md:p-12 shadow-[0_20px_50px_-12px_rgba(214,170,43,0.3)] border border-amber-500/30"
      >
        <div className="relative z-10 space-y-8">
          <div className="space-y-2">
            <span className="text-amber-400 text-sm font-mono font-bold uppercase tracking-widest drop-shadow-[0_0_8px_rgba(214,170,43,0.8)]">Total Balance on {selectedChain.name}</span>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl md:text-7xl font-black tracking-tighter text-white font-mono drop-shadow-[0_0_15px_rgba(214,170,43,0.4)]">
                {isNativeLoading ? "..." : currency ? formatCurrency(totalBalanceUsd, currency) : `$${totalBalanceUsd.toFixed(2)}`}
              </span>
              <span className="text-amber-400 text-xl font-mono font-bold drop-shadow-[0_0_10px_rgba(214,170,43,0.6)]">{currency?.code || "USD"}</span>
            </div>
            {currency && currency.code !== 'USD' && (
              <div className="text-amber-200/60 text-sm font-mono font-bold">
                ≈ {formatCurrency(totalBalanceUsd, { code: 'USD', symbol: '$', rate: 1 })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4">
            <Link to="/app/buy" className="flex items-center gap-2 px-6 py-3 bg-amber-500/10 text-amber-400 border border-amber-500/50 rounded-2xl font-bold hover:bg-amber-500/20 transition-all font-mono shadow-[0_0_20px_rgba(214,170,43,0.2)] hover:shadow-[0_0_30px_rgba(214,170,43,0.4)]">
              <Plus size={20} />
              Add Cash
            </Link>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-[color:var(--azix-gold)]/20 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCI+PHBhdGggZD0iTTAgMGgyNHYyNEgwem0xIDIzaDIydjFIMXpNMjMgMHYyNGgxVjB6IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDIiLz48L3N2Zz4=')] opacity-50 pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-amber-600/20 rounded-full blur-[80px] pointer-events-none" />
      </motion.div>

      {/* Assets & Activity Grid */}
      <div className="grid md:grid-cols-2 gap-10">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-bold">Your Assets</h3>
            <button className="text-sm text-[color:var(--azix-green)] font-medium hover:underline">View All</button>
          </div>
          <div className="grid gap-4">
            {/* Native Token */}
            <AssetRow chain={selectedChain} account={account} />
            
            {/* Stablecoins for this chain */}
            {(STABLECOINS[selectedChain.id as keyof typeof STABLECOINS] || []).map((token) => (
              <AssetRow 
                key={token.address} 
                chain={selectedChain} 
                account={account} 
                token={token}
              />
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-bold">Recent Activity</h3>
            <Link to="/transactions" className="text-sm text-[color:var(--azix-green)] font-medium hover:underline">View History</Link>
          </div>
          <div className="space-y-4">
            {isActivityLoading ? (
              <div className="flex flex-col items-center py-10 gap-2 text-slate-500">
                <Loader2 size={24} className="animate-spin text-[color:var(--azix-green)]" />
                <span className="text-xs">Fetching activity...</span>
              </div>
            ) : recentActivity.length === 0 ? (
              <div className="text-center py-10 text-slate-500 text-sm">
                No recent activity found.
              </div>
            ) : recentActivity.map((tx) => (
              <RecentActivityRow 
                key={tx.hash}
                type={tx.type} 
                amount={formatTxValue(tx.value, tx.tokenDecimal ? parseInt(tx.tokenDecimal) : 18)} 
                token={tx.tokenSymbol || tx.nativeSymbol} 
                target={tx.type === 'send' ? `To: ${tx.to.slice(0, 6)}...` : `From: ${tx.from.slice(0, 6)}...`} 
                date={new Date(parseInt(tx.timeStamp) * 1000).toISOString()} 
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function RecentActivityRow({ type, amount, token, target, date }: any) {
  return (
    <div className="flex items-center justify-between p-4 rounded-2xl bg-white/40 border border-slate-200/50 hover:bg-white transition-all cursor-pointer group">
      <div className="flex items-center gap-3">
        <div className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center",
          type === 'send' ? "bg-orange-500/10 text-orange-500" : 
          type === 'receive' ? "bg-emerald-500/10 text-emerald-500" : 
          "bg-[color:var(--azix-green)]/10 text-[color:var(--azix-green)]"
        )}>
          {type === 'send' ? <ArrowUpRight size={18} /> : 
           type === 'receive' ? <ArrowDownLeft size={18} /> : 
           <CreditCard size={18} />}
        </div>
        <div>
          <div className="font-bold text-sm capitalize">{type}</div>
          <div className="text-slate-500 text-xs">{target}</div>
        </div>
      </div>
      <div className="text-right">
        <div className={cn(
          "font-bold text-sm",
          type === 'receive' ? "text-emerald-500" : "text-slate-700"
        )}>
          {type === 'receive' ? '+' : '-'}{amount} {token}
        </div>
        <div className="text-slate-500 text-[10px]">{formatDate(date)}</div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

interface AssetRowProps {
  chain: any;
  account: any;
  token?: {
    symbol: string;
    address: string;
    decimals: number;
  };
  [key: string]: any;
}

function AssetRow({ chain, account, token }: AssetRowProps) {
  const [tokenPrice, setTokenPrice] = useState<number>(token ? 1 : 2500);
  const [currency, setCurrency] = useState<CurrencyInfo | null>(null);

  const { data: balance, isLoading } = useWalletBalance({
    client,
    chain,
    address: account?.address,
    tokenAddress: token?.address,
  });

  useEffect(() => {
    const init = async () => {
      if (!token) {
        const price = await getTokenPrice(chain.name.toLowerCase());
        setTokenPrice(price);
      } else {
        setTokenPrice(1); // Stablecoins are $1
      }
      const curr = await getUserCurrency();
      setCurrency(curr);
    };
    init();
  }, [chain, token]);

  const usdValue = parseFloat(balance?.displayValue || "0") * tokenPrice;

  return (
    <div className="group flex items-center justify-between p-5 rounded-3xl bg-white/40 border border-slate-200/50 hover:bg-white hover:border-slate-300 transition-all cursor-pointer">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center group-hover:bg-slate-100 transition-colors">
          <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-[color:var(--azix-green)] font-bold text-[10px]">
            {chain.name.charAt(0)}
          </div>
        </div>
        <div>
          <div className="font-bold text-lg">{token ? token.symbol : chain.name}</div>
          <div className="text-slate-500 text-sm">{token ? 'Stablecoin' : 'Native Token'}</div>
        </div>
      </div>
      <div className="text-right">
        <div className="font-bold text-lg">
          {isLoading ? "..." : `${parseFloat(balance?.displayValue || "0").toFixed(4)} ${balance?.symbol}`}
        </div>
        <div className="text-slate-500 text-sm">
          {isLoading ? "..." : currency ? formatCurrency(usdValue, currency) : `$${usdValue.toFixed(2)}`}
        </div>
      </div>
    </div>
  );
}
