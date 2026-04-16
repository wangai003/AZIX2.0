import React, { useEffect, useState } from 'react';
import { useActiveAccount } from "thirdweb/react";
import { ArrowUpRight, ArrowDownLeft, ExternalLink, Filter, Search, CreditCard, Loader2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatDate } from '../services/currencyService';
import { SUPPORTED_CHAINS } from '../constants';
import { fetchAllHistory, formatTxValue } from '../services/transactionService';

export default function TransactionsPage() {
  const account = useActiveAccount();
  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;

    const loadHistory = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const history = await fetchAllHistory(account.address, SUPPORTED_CHAINS);
        setTransactions(history);
      } catch (err) {
        console.error(err);
        setError("Failed to load transaction history. Please try again later.");
      } finally {
        setIsLoading(false);
      }
    };

    loadHistory();
  }, [account]);

  if (!account) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">History</h1>
          <p className="text-slate-600">Your real-time on-chain activity across all networks.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search..." 
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-[color:var(--azix-green)] outline-none transition-all text-sm"
            />
          </div>
          <button className="p-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition-colors">
            <Filter size={20} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 flex items-center gap-3">
          <AlertCircle size={20} />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="bg-white/40 border border-slate-200/50 rounded-[2.5rem] overflow-hidden backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="px-8 py-5 text-sm font-medium text-slate-500 uppercase tracking-wider">Transaction</th>
                <th className="px-8 py-5 text-sm font-medium text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="px-8 py-5 text-sm font-medium text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-8 py-5 text-sm font-medium text-slate-500 uppercase tracking-wider">Date</th>
                <th className="px-8 py-5 text-sm font-medium text-slate-500 uppercase tracking-wider"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-500">
                      <Loader2 size={32} className="animate-spin text-[color:var(--azix-green)]" />
                      <p className="text-sm font-medium">Fetching on-chain data...</p>
                    </div>
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-slate-500">
                    No transactions found for this wallet.
                  </td>
                </tr>
              ) : transactions.map((tx, i) => (
                <motion.tr 
                  key={tx.hash}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="hover:bg-slate-50/30 transition-colors group cursor-pointer"
                >
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center",
                        tx.type === 'send' ? "bg-orange-500/10 text-orange-500" : 
                        tx.type === 'receive' ? "bg-emerald-500/10 text-emerald-500" : 
                        "bg-[color:var(--azix-green)]/10 text-[color:var(--azix-green)]"
                      )}>
                        {tx.type === 'send' ? <ArrowUpRight size={20} /> : 
                         tx.type === 'receive' ? <ArrowDownLeft size={20} /> : 
                         <CreditCard size={20} />}
                      </div>
                      <div>
                        <div className="font-bold capitalize">{tx.type}</div>
                        <div className="text-slate-500 text-[10px] font-medium uppercase tracking-wider">
                          {tx.chainName}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className={cn(
                      "font-bold text-lg",
                      tx.type === 'send' ? "text-slate-900" : "text-emerald-500"
                    )}>
                      {tx.type === 'send' ? '-' : '+'}{formatTxValue(tx.value, tx.tokenDecimal ? parseInt(tx.tokenDecimal) : 18)} {tx.tokenSymbol || tx.nativeSymbol}
                    </div>
                    <div className="text-slate-500 text-[10px] font-mono truncate max-w-[150px]">
                      {tx.type === 'send' ? `To: ${tx.to}` : `From: ${tx.from}`}
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        tx.status === 'completed' ? "bg-emerald-500" : "bg-red-500"
                      )} />
                      <span className="text-sm font-medium text-slate-700 capitalize">{tx.status}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-slate-600 text-sm">
                    {formatDate(new Date(parseInt(tx.timeStamp) * 1000).toISOString())}
                  </td>
                  <td className="px-8 py-6 text-right">
                    <a 
                      href={`${tx.explorerUrl}/tx/${tx.hash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-slate-500 hover:text-slate-900 transition-colors inline-block"
                    >
                      <ExternalLink size={18} />
                    </a>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
