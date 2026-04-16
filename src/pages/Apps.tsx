import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingBag, 
  BarChart3, 
  Ticket, 
  Users, 
  Settings as SettingsIcon,
  ExternalLink,
  ArrowRight,
  Pickaxe,
  X,
  RefreshCw,
  Globe
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const APPS = [
  {
    id: 'rewards',
    name: 'Akofa Rewards',
    description: 'Claim and track your Akofa rewards in a secure and user-friendly interface.',
    icon: Pickaxe,
    color: 'bg-[color:var(--azix-green)]',
    tag: 'Earning',
    status: 'New'
  },
  {
    id: 'marketplace',
    name: 'Azix Fusion',
    description: 'The premier decentralized marketplace for digital assets and collectibles.',
    icon: ShoppingBag,
    color: 'bg-purple-500',
    tag: 'Marketplace',
    status: 'Live'
  },
  {
    id: 'analytics',
    name: 'Analytics',
    description: 'Deep insights into your portfolio performance and market trends.',
    icon: BarChart3,
    color: 'bg-blue-500',
    tag: 'Tools',
    status: 'Beta'
  },
  {
    id: 'raffles',
    name: 'Raffles Hub',
    description: 'Participate in exclusive raffles and win rare digital rewards.',
    icon: Ticket,
    color: 'bg-orange-500',
    tag: 'Gaming',
    status: 'Live'
  },
  {
    id: 'community',
    name: 'Community Hub',
    description: 'Connect with other users, join DAOs, and participate in governance.',
    icon: Users,
    color: 'bg-emerald-500',
    tag: 'Social',
    status: 'New'
  },
  {
    id: 'settings',
    name: 'Settings',
    description: 'Configure your wallet preferences, security, and notifications.',
    icon: SettingsIcon,
    color: 'bg-zinc-500',
    tag: 'System',
    status: 'Live'
  }
];

import { useNavigate } from 'react-router-dom';

const APP_URLS: Record<string, string> = {
  marketplace: 'https://buy-sell-marketplace-qigz.vercel.app/'
};

export default function AppsPage() {
  const navigate = useNavigate();
  const [activeApp, setActiveApp] = useState<{ id: string; name: string; url: string } | null>(null);
  const [iframeKey, setIframeKey] = useState(0);

  return (
    <>
    {/* In-App Browser Modal */}
    <AnimatePresence>
      {activeApp && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex flex-col bg-white"
        >
          {/* Browser Chrome */}
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="flex items-center gap-3 px-4 py-3 bg-white border-b border-slate-200 shrink-0"
          >
            <button
              onClick={() => setActiveApp(null)}
              className="p-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
            >
              <X size={16} />
            </button>
            <div className="flex items-center gap-2 flex-1 bg-slate-50 rounded-xl px-3 py-1.5 min-w-0">
              <Globe size={13} className="text-slate-600 shrink-0" />
              <span className="text-xs text-slate-700 truncate">{activeApp.url}</span>
            </div>
            <button
              onClick={() => setIframeKey(k => k + 1)}
              className="p-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
            >
              <RefreshCw size={16} />
            </button>
          </motion.div>

          {/* Iframe */}
          <iframe
            key={iframeKey}
            src={activeApp.url}
            title={activeApp.name}
            className="flex-1 w-full border-none"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          />
        </motion.div>
      )}
    </AnimatePresence>

    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Apps</h1>
          <p className="text-slate-600">Discover and launch integrated mini-applications.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {APPS.map((app, i) => (
          <motion.div
            key={app.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => {
              if (app.id === 'community') navigate('/app/apps/community');
              if (app.id === 'rewards') navigate('/app/apps/rewards');
              if (app.id === 'raffles') navigate('/app/apps/raffles');
              if (app.id === 'analytics') navigate('/app/apps/analytics');
              if (APP_URLS[app.id]) {
                setActiveApp({ id: app.id, name: app.name, url: APP_URLS[app.id] });
                setIframeKey(k => k + 1);
              }
            }}
            className="group relative bg-white/40 border border-slate-200/50 rounded-[2rem] p-6 hover:bg-white/60 transition-all duration-300 cursor-pointer overflow-hidden"
          >
            {/* Background Glow */}
            <div className={cn(
              "absolute -right-10 -top-10 w-32 h-32 blur-[80px] opacity-0 group-hover:opacity-20 transition-opacity duration-500",
              app.color
            )} />

            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between">
                <div className={cn(
                  "p-3 rounded-2xl text-slate-900 shadow-lg",
                  app.color
                )}>
                  <app.icon size={24} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 rounded-md bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    {app.tag}
                  </span>
                  {app.status === 'New' && (
                    <span className="px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-500 text-[10px] font-bold uppercase tracking-wider">
                      New
                    </span>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold group-hover:text-[color:var(--azix-green)] transition-colors">{app.name}</h3>
                <p className="text-slate-600 text-sm mt-2 leading-relaxed">
                  {app.description}
                </p>
              </div>

              <div className="pt-4 flex items-center justify-between">
                <div className="flex items-center gap-1 text-xs font-medium text-slate-500 group-hover:text-slate-700 transition-colors">
                  <span>Launch App</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </div>
                <ExternalLink size={16} className="text-zinc-600 group-hover:text-slate-600 transition-colors" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Featured Section */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.6 }}
        className="relative rounded-[2.5rem] bg-gradient-to-br from-blue-600 to-indigo-700 p-8 md:p-12 overflow-hidden shadow-2xl shadow-blue-600/20"
      >
        <div className="absolute right-0 top-0 w-1/2 h-full bg-white/5 skew-x-12 translate-x-1/4" />
        <div className="relative z-10 max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Coming Soon
          </div>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tighter leading-none">
            Build Your Own <br />
            Mini Application
          </h2>
          <p className="text-blue-100 text-lg opacity-80">
            The AZIX SDK allows developers to build and integrate their own applications directly into the wallet ecosystem.
          </p>
          <button className="px-8 py-4 bg-white text-blue-600 rounded-2xl font-bold hover:bg-blue-50 transition-all shadow-xl shadow-black/10">
            Developer Docs
          </button>
        </div>
      </motion.div>
    </div>
    </>
  );
}
