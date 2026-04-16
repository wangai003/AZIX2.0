import React, { useState } from 'react';
import { useActiveAccount, PayEmbed } from "thirdweb/react";
import { CreditCard, Landmark, Apple, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { client } from '../thirdwebClient';
import { SUPPORTED_CHAINS } from '../constants';

export default function BuyPage() {
  const account = useActiveAccount();

  if (!account) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Buy Crypto</h1>
          <p className="text-slate-600">Add funds to your wallet using fiat or other crypto.</p>
        </div>
        <div className="px-4 py-2 bg-[color:var(--azix-green)]/10 border border-[color:var(--azix-green)]/20 rounded-xl text-[color:var(--azix-green)] text-sm font-bold flex items-center gap-2">
          <ShieldCheck size={16} />
          Secure Checkout
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-10">
        <div className="lg:col-span-3">
          <div className="bg-white/50 border border-slate-200 rounded-[2.5rem] p-2 backdrop-blur-xl overflow-hidden">
            <PayEmbed 
              client={client}
              theme="dark"
              payOptions={{
                prefillBuy: {
                  chain: SUPPORTED_CHAINS[0],
                  amount: "100",
                  allowEdits: {
                    amount: true,
                    chain: true,
                    token: true,
                  }
                }
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-bold px-2">Why use AZIX?</h3>
          
          <div className="space-y-4">
            <div className="p-6 rounded-3xl bg-white/40 border border-slate-200/50 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[color:var(--azix-green)]/10 flex items-center justify-center text-[color:var(--azix-green)]">
                <ShieldCheck size={20} />
              </div>
              <h4 className="font-bold">Secure & Non-Custodial</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                You always maintain full control of your keys. We never have access to your funds.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white/40 border border-slate-200/50 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600/10 flex items-center justify-center text-emerald-500">
                <Zap size={20} />
              </div>
              <h4 className="font-bold">Instant Settlement</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                Most purchases are settled within minutes directly to your wallet address.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-[color:var(--azix-green)]/5 border border-blue-500/10 space-y-3">
            <div className="flex items-center gap-2 text-[color:var(--azix-green)] font-bold">
              <CreditCard size={18} />
              Multiple Methods
            </div>
            <p className="text-slate-600 text-sm leading-relaxed">
              Pay with Credit Card, Apple Pay, Google Pay, or even other cryptocurrencies via cross-chain swaps.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
