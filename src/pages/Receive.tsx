import React, { useState } from 'react';
import { useActiveAccount } from "thirdweb/react";
import { Copy, Share2, ShieldCheck, Check } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ReceivePage() {
  const account = useActiveAccount();
  const [copied, setCopied] = useState(false);

  if (!account) return null;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(account.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Receive Crypto</h1>
        <p className="text-slate-600">Your unique wallet address for all supported chains.</p>
      </div>

      <div className="bg-white/50 border border-slate-200 rounded-[2.5rem] p-8 md:p-12 backdrop-blur-xl text-center space-y-10">
        {/* QR Code */}
        <div className="flex justify-center">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-6 bg-white rounded-[2rem] shadow-2xl shadow-white/5"
          >
            <div className="w-48 h-48 bg-white flex items-center justify-center rounded-xl overflow-hidden">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${account.address}`}
                alt="Wallet QR Code"
                className="w-full h-full"
              />
            </div>
          </motion.div>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-500 uppercase tracking-widest">Your Wallet Address</span>
            <div className="flex items-center justify-center gap-3 p-4 bg-white border border-slate-200 rounded-2xl group cursor-pointer" onClick={copyToClipboard}>
              <span className="font-mono text-sm md:text-base break-all text-slate-700">{account.address}</span>
              {copied ? <Check size={18} className="text-emerald-500 shrink-0" /> : <Copy size={18} className="text-slate-500 group-hover:text-[color:var(--azix-green)] transition-colors shrink-0" />}
            </div>
          </div>

          <div className="flex gap-4">
            <button 
              onClick={copyToClipboard}
              className="flex-1 flex items-center justify-center gap-2 py-4 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-2xl font-bold transition-all"
            >
              <Copy size={20} />
              Copy
            </button>
            <button className="flex-1 flex items-center justify-center gap-2 py-4 bg-[color:var(--azix-green)] hover:bg-[color:var(--azix-green-dark)] text-white rounded-2xl font-bold transition-all">
              <Share2 size={20} />
              Share
            </button>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-200">
          <div className="flex items-center justify-center gap-2 text-slate-500 text-sm">
            <ShieldCheck size={16} className="text-emerald-500" />
            Only send assets on supported networks (Ethereum, Base, Polygon, etc.)
          </div>
        </div>
      </div>
    </div>
  );
}
