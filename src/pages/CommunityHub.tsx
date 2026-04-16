import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useCommunity } from '../context/CommunityContext';
import { 
  AlertCircle, 
  Loader2, 
  Wallet
} from 'lucide-react';
import { ConnectButton } from "thirdweb/react";
import { client } from "../thirdwebClient";
import { wallets } from "../thirdwebClient";
import { CommunitySidebar } from '../components/community/CommunitySidebar';
import { ChannelList } from '../components/community/ChannelList';
import { ChatArea } from '../components/community/ChatArea';
import { ArticleFeed } from '../components/community/ArticleFeed';
import { DMList } from '../components/community/DMList';
import { DiscoverCommunities } from '../components/community/DiscoverCommunities';

const CommunityHub: React.FC = () => {
  const { profile, loading: authLoading, error: authError, isConfigured } = useAuth();
  const { activeTab, loading: communityLoading } = useCommunity();

  if (!isConfigured) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white text-center">
        <div className="w-24 h-24 bg-amber-600/10 rounded-full flex items-center justify-center mb-8 text-amber-500">
          <AlertCircle size={48} />
        </div>
        <h2 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">Authentication Setup Required</h2>
        <p className="text-slate-500 max-w-md mb-10 text-lg leading-relaxed">
          To enable community features like chat, articles, and DMs, configure your authentication environment (Supabase and Thirdweb credentials).
        </p>
        
        <div className="bg-white/50 p-6 rounded-2xl border border-slate-200 text-left max-w-lg w-full mb-8">
          <h3 className="text-slate-900 font-semibold mb-4 flex items-center gap-2">
            <span className="w-6 h-6 bg-[color:var(--azix-green)] rounded-full flex items-center justify-center text-xs">1</span>
            How to configure:
          </h3>
          <ol className="space-y-4 text-slate-600 text-sm">
            <li>1. Open the <b>Settings</b> menu (top right icon).</li>
            <li>2. Add your Supabase and Thirdweb environment variables (URL, anon key, client id, etc.).</li>
            <li>3. Refresh the application to apply changes.</li>
          </ol>
        </div>

        <p className="text-zinc-600 text-sm italic">
          Note: You can find these values in your Supabase and Thirdweb dashboards.
        </p>
      </div>
    );
  }

  if (authLoading || communityLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-white text-slate-600">
        <Loader2 className="animate-spin mb-4 text-[color:var(--azix-green)]" size={48} />
        <p className="text-lg font-medium animate-pulse">Initializing Community Hub...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white text-center">
        <div className="w-24 h-24 bg-[color:var(--azix-green)]/10 rounded-full flex items-center justify-center mb-8 text-[color:var(--azix-green)]">
          <Wallet size={48} />
        </div>
        <h2 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">Connect Your Wallet</h2>
        <p className="text-slate-500 max-w-md mb-10 text-lg leading-relaxed">
          Join the community, participate in DAOs, and chat with other members. 
          Your wallet is your identity.
        </p>
        
        <div className="scale-125">
          <ConnectButton client={client} wallets={wallets} theme="dark" />
        </div>

        {authError && (
          <div className="mt-8 flex items-center gap-2 text-red-500 bg-red-500/10 px-6 py-3 rounded-xl border border-red-500/20">
            <AlertCircle size={20} />
            <span className="font-medium">{authError}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 flex h-[calc(100vh-64px)] overflow-hidden bg-white">
      {/* Sidebar - Community Navigation */}
      <CommunitySidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {activeTab === 'communities' && (
          <>
            <ChannelList />
            <ChatArea />
            <ArticleFeed />
          </>
        )}

        {activeTab === 'dms' && <DMList />}
        
        {activeTab === 'discover' && <DiscoverCommunities />}
      </div>
    </div>
  );
};

export default CommunityHub;
