import React, { Suspense, useEffect } from 'react';
import trackEvent from './utils/analytics';
import Skeleton from './components/ui/Skeleton';
import { ToastProvider } from './components/ui/Toast';
// Custom cursor removed to preserve native OS cursor behavior
import { CursorProvider } from './context/CursorContext';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { ThirdwebProvider, ConnectButton, useActiveAccount, useAutoConnect } from "thirdweb/react";
import { inAppWallet, createWallet } from "thirdweb/wallets";
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { client, wallets } from './thirdwebClient';
import { Send, ArrowDownLeft, CreditCard, History, Settings, LayoutDashboard, LogOut, AlertCircle, LayoutGrid } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { supabase } from './supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { AuthProvider } from './context/AuthContext';
import { CommunityProvider } from './context/CommunityContext';
import LandingPage from './components/landing/LandingPage';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Components
import Dashboard from './pages/Dashboard';
import SendPage from './pages/Send';
import ReceivePage from './pages/Receive';
import BuyPage from './pages/Buy';
import TransactionsPage from './pages/Transactions';

// Lazy-load heavier or less-frequently-used app pages to improve initial bundle
const AppsPage = React.lazy(() => import('./pages/Apps'));
const CommunityHubPage = React.lazy(() => import('./pages/CommunityHub'));
const RewardsPage = React.lazy(() => import('./pages/Rewards'));
const RafflesPage = React.lazy(() => import('./pages/Raffles'));
const AnalyticsDashboard = React.lazy(() => import('./pages/AnalyticsDashboard'));
const ProfileSetupPage = React.lazy(() => import('./components/account/ProfileSetup'));
// wallets moved to thirdwebClient.ts

export default function App() {
  return (
    <ThirdwebProvider>
      <AuthProvider>
        <CommunityProvider>
          <ToastProvider>
            <CursorProvider>
              <Router>
                        <ErrorBoundary>
                          <div className="min-h-screen bg-[color:var(--bg)] text-slate-900 selection:bg-[color:var(--azix-green)]/30">
                            <AppRoutes />
                          </div>
                        </ErrorBoundary>
              </Router>
            </CursorProvider>
          </ToastProvider>
        </CommunityProvider>
      </AuthProvider>
    </ThirdwebProvider>
  );
}

function AppRoutes() {
  const account = useActiveAccount();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, session, loading: authLoading, profileComplete, signOut } = useAuth() as {
    user: any;
    session: any;
    loading: boolean;
    profileComplete: boolean;
    signOut: () => Promise<void>;
  };

  // Auto-connect to previously connected wallets
  useAutoConnect({
    client,
    wallets,
  });

  // Require a valid Supabase session to access the app
  const isAuthenticated = !!session?.user;

  // Session timeout effect - must be called before conditional returns
  useEffect(() => {
    if (!isAuthenticated) return;

    let timeoutId: ReturnType<typeof setTimeout>;

    const resetTimeout = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      timeoutId = window.setTimeout(async () => {
        try {
          await signOut();
        } catch (err) {
          console.error('Auto logout failed:', err);
        }
        navigate('/', { replace: true });
      }, 120000); // 2 minutes
    };

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];

    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, resetTimeout, { passive: true });
    });

    resetTimeout();

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, resetTimeout);
      });
    };
  }, [isAuthenticated, signOut, navigate]);

  // If auth is loading, avoid rendering routes
  if (authLoading) return null;

  // Public landing at '/', authenticated users go to '/app'
  return (
    <Routes>
      {/* Legacy redirects for old paths to new /app/* structure */}
      <Route path="/apps/*" element={<LegacyRedirect toPrefix="/app/apps" />} />
      <Route path="/apps" element={<LegacyRedirect toPrefix="/app/apps" />} />
      <Route path="/send" element={<LegacyRedirect toPrefix="/app/send" />} />
      <Route path="/receive" element={<LegacyRedirect toPrefix="/app/receive" />} />
      <Route path="/buy" element={<LegacyRedirect toPrefix="/app/buy" />} />
      <Route path="/transactions" element={<LegacyRedirect toPrefix="/app/transactions" />} />
      <Route path="/" element={isAuthenticated ? <Navigate to="/app" replace /> : <LandingPage />} />
      <Route path="/login" element={isAuthenticated ? (profileComplete ? <Navigate to="/app" replace /> : <Navigate to="/profile-setup" replace />) : <LoginPage />} />
      <Route path="/profile-setup" element={isAuthenticated ? (profileComplete ? <Navigate to="/app" replace /> : <ProfileSetupPage />) : <Navigate to="/login" replace />} />
      <Route path="/app/*" element={isAuthenticated && profileComplete ? <AuthenticatedLayout /> : <Navigate to={isAuthenticated ? "/profile-setup" : "/login"} replace />} />
    </Routes>
  );
}

// Small helper component to redirect legacy paths while preserving the remainder
function LegacyRedirect({ toPrefix }: { toPrefix: string }) {
  const loc = useLocation();
  // find remainder after first path segment
  const remainder = loc.pathname.replace(/^\/[^/]*/,'');
  return <Navigate to={toPrefix + remainder} replace />;
}

function LoginPage() {
  const isKeyMissing = !(import.meta as any).env.VITE_THIRDWEB_CLIENT_ID;
  const [email, setEmail] = React.useState('');
  const [message, setMessage] = React.useState<string | null>(null);

  const handleEmailSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email });
      try {
        const domain = email.split('@')[1] ?? 'unknown';
        trackEvent('login_email_submitted', { domain });
      } catch {}
      if (error) setMessage('Failed to send signin link.');
      else setMessage('Check your email for the sign-in link.');
    } catch (err) {
      console.error(err);
      setMessage('Unexpected error.');
    }
  };

  const handleOAuthSignIn = async (provider: 'google' | 'github') => {
    setMessage(null);
    try {
      await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin + '/login'
        }
      });
    } catch (err) {
      console.error(err);
      setMessage('OAuth sign-in failed.');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-gradient-to-b from-[#0A0A0B] to-slate-50">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-8 text-center"
      >
        <div className="flex justify-center">
          <img src="https://files.catbox.moe/anonp3.png" alt="AZIX" className="h-24 w-auto object-contain drop-shadow-xl" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">AZIX</h1>
          <p className="text-slate-500 text-lg">The secure gateway to your digital assets.</p>
        </div>

        {isKeyMissing && (
          <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-500 text-sm flex items-start gap-3 text-left">
            <AlertCircle className="shrink-0 mt-0.5" size={18} />
            <div>
              <p className="font-bold">Configuration Required</p>
              <p className="opacity-80">Please add your Thirdweb Client ID to the environment variables (Secrets) to enable wallet connectivity.</p>
            </div>
          </div>
        )}

        <div className="bg-slate-100/50 border border-slate-200 p-8 rounded-3xl backdrop-blur-xl">
          <p className="mb-6 text-slate-600">Sign in with email or connect a wallet to get started</p>
          <div className="grid gap-3 mb-6">
            <button
              type="button"
              onClick={() => handleOAuthSignIn('google')}
              className="w-full bg-white text-slate-900 rounded-xl py-3 font-semibold"
            >
              Continue with Google
            </button>
            <button
              type="button"
              onClick={() => handleOAuthSignIn('github')}
              className="w-full bg-slate-100 text-slate-900 rounded-xl py-3 font-semibold"
            >
              Continue with GitHub
            </button>
          </div>
          <form onSubmit={handleEmailSignIn} className="space-y-4 mb-6">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full p-3 rounded-xl bg-slate-100 border border-slate-300"
            />
            <button type="submit" className="w-full bg-[color:var(--azix-green)] hover:bg-blue-700 text-slate-900 rounded-xl py-3 font-semibold">Send sign-in link</button>
            {message && <div className="text-sm text-slate-500 mt-2">{message}</div>}
          </form>

          <div className="flex justify-center">
            <div onClick={() => trackEvent('connect_attempt', { location: 'login_page' })}>
              <ConnectButton client={client} wallets={wallets} theme="dark" />
            </div>
          </div>
        </div>
        
        <p className="text-xs text-slate-500 max-w-xs mx-auto">
          By connecting, you agree to our Terms of Service and Privacy Policy.
        </p>
      </motion.div>
    </div>
  );
}

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/app' },
    { icon: LayoutGrid, label: 'Apps', path: '/app/apps' },
    { icon: Send, label: 'Send', path: '/app/send' },
    { icon: ArrowDownLeft, label: 'Receive', path: '/app/receive' },
    { icon: CreditCard, label: 'Buy', path: '/app/buy' },
    { icon: History, label: 'History', path: '/app/transactions' },
  ];

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 border-r border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 mb-10 px-2">
          <img src="https://files.catbox.moe/anonp3.png" alt="AZIX" className="h-9 w-auto object-contain" />
          <span className="text-xl font-bold tracking-tight">AZIX</span>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                location.pathname === item.path 
                  ? "bg-[color:var(--azix-green)] text-slate-900 shadow-lg shadow-md" 
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <item.icon size={20} className={cn(
                "transition-transform group-hover:scale-110",
                location.pathname === item.path ? "text-slate-900" : "text-slate-500"
              )} />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-200">
          <ConnectButton
            client={client}
            wallets={wallets}
            theme="dark"
            detailsButton={{
              className: "w-full !bg-slate-100 !border-slate-200 !rounded-xl"
            }}
          />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-white relative">
        <div className="max-w-5xl mx-auto p-6 md:p-10">
          <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <Suspense fallback={<Skeleton />}>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/send" element={<SendPage />} />
                    <Route path="/receive" element={<ReceivePage />} />
                    <Route path="/buy" element={<BuyPage />} />
                    <Route path="/transactions" element={<TransactionsPage />} />
                    <Route path="/apps" element={<AppsPage />} />
                    <Route path="/apps/raffles" element={<RafflesPage />} />
                    <Route path="/apps/community" element={<CommunityHubPage />} />
                    <Route path="/apps/rewards" element={<RewardsPage />} />
                    <Route path="/apps/analytics" element={<AnalyticsDashboard />} />
                  </Routes>
                </Suspense>
              </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-t border-slate-200 px-6 py-4 flex justify-between items-center z-50">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "p-2 rounded-lg transition-colors",
              location.pathname === item.path ? "text-blue-500" : "text-slate-500"
            )}
          >
            <item.icon size={24} />
          </Link>
        ))}
      </nav>
    </div>
  );
}
