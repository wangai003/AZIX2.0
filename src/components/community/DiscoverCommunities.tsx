import React, { useState, useEffect } from 'react';
import { useCommunity } from '../../context/CommunityContext';
import { useAuth } from '../../context/AuthContext';
import { supabase, type Database } from '../../supabase';
import { Search, Compass, Users, Plus, Check, X, Shield, Info } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Community {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  members: string[];
  owner_id: string;
  created_at: number;
}

export const DiscoverCommunities: React.FC = () => {
  const { activeTab, setActiveTab, setSelectedCommunity } = useCommunity();
  const { profile, canAccessCommunity } = useAuth();
  const [allCommunities, setAllCommunities] = useState<Community[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newComm, setNewComm] = useState({ name: '', description: '', icon: '🌐' });

  useEffect(() => {
    if (activeTab !== 'discover' || !canAccessCommunity) return;

    const fetchComms = async () => {
      const { data, error } = await supabase
        .from('communities')
        .select('*')
        .limit(20);

      if (error) {
        console.error("Error fetching communities:", error);
        return;
      }

      if (data) {
        setAllCommunities(data as Community[]);
      }
    };

    fetchComms();
  }, [activeTab]);

  const handleJoin = async (community: Community) => {
    if (!canAccessCommunity || !profile) return;

    try {
      // Add user to members array
      const memberId = profile.address || profile.uid;
      const { error } = await supabase
        .from('communities')
        .update({ members: [...community.members, memberId] })
        .eq('id', community.id);

      if (error) throw error;
      
      setSelectedCommunity(community);
      setActiveTab('communities');
    } catch (error) {
      console.error('Error joining community:', error);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAccessCommunity || !profile) return;

    try {
      const { data: newCommunity, error } = await supabase
        .from('communities')
        .insert({
          name: newComm.name,
          description: newComm.description,
          icon: newComm.icon,
          owner_id: profile.uid,
          members: [profile.address || profile.uid],
          created_at: Date.now()
        })
        .select()
        .single();

      if (error) throw error;

      // Create default channel
      if (newCommunity) {
        await supabase
          .from('channels')
          .insert({
            community_id: newCommunity.id,
            name: 'general',
            type: 'text'
          });
      }

      setShowCreate(false);
      setActiveTab('communities');
      setSelectedCommunity(newCommunity as Community);
    } catch (error) {
      console.error('Error creating community:', error);
    }
  };

  if (activeTab !== 'discover') return null;

  const filteredComms = allCommunities.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex-1 flex flex-col bg-white/10 overflow-y-auto">
      <div className="max-w-5xl mx-auto w-full p-8 space-y-12">
        <div className="text-center space-y-4">
          <h1 className="text-5xl font-bold text-slate-900 tracking-tight">Discover Communities</h1>
          <p className="text-slate-500 text-lg max-w-2xl mx-auto">
            Find and join groups that match your interests. From DAOs to gaming guilds, explore the ecosystem.
          </p>
          <div className="max-w-xl mx-auto relative group">
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-[color:var(--azix-green)] transition-colors" />
            <input 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for communities..."
              className="w-full bg-slate-50/50 border border-slate-300/50 rounded-2xl py-4 pl-12 pr-4 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all shadow-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <button 
            onClick={() => setShowCreate(true)}
            className="bg-slate-50/30 border-2 border-dashed border-slate-300/50 rounded-3xl p-8 flex flex-col items-center justify-center gap-4 hover:border-blue-500/50 hover:bg-slate-50/50 transition-all group"
          >
            <div className="w-16 h-16 rounded-full bg-[color:var(--azix-green)]/10 flex items-center justify-center text-[color:var(--azix-green)] group-hover:scale-110 transition-transform">
              <Plus size={32} />
            </div>
            <div className="text-center">
              <div className="font-bold text-lg">Create Community</div>
              <p className="text-sm text-slate-500">Start your own space</p>
            </div>
          </button>

          {filteredComms.map(community => {
            const isMember = community.members.includes(profile?.address || '');
            return (
              <div key={community.id} className="bg-white/50 border border-slate-200/50 rounded-3xl p-6 space-y-6 hover:border-slate-300/50 transition-all flex flex-col">
                <div className="flex items-center justify-between">
                  <div className="text-4xl">{community.icon}</div>
                  <div className="flex items-center gap-1 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <Users size={14} />
                    {community.members.length} Members
                  </div>
                </div>
                <div className="flex-1 space-y-2">
                  <h3 className="text-xl font-bold text-slate-900">{community.name}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed line-clamp-2">
                    {community.description}
                  </p>
                </div>
                <button 
                  onClick={() => isMember ? (setSelectedCommunity(community), setActiveTab('communities')) : handleJoin(community)}
                  className={cn(
                    "w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2",
                    isMember 
                      ? "bg-slate-50 text-slate-600 hover:bg-zinc-700" 
                      : "bg-[color:var(--azix-green)] text-slate-900 hover:bg-blue-500 shadow-lg shadow-blue-600/20"
                  )}
                >
                  {isMember ? <><Check size={18} /> Joined</> : 'Join Community'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-3xl p-8 space-y-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setShowCreate(false)}
              className="absolute top-6 right-6 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <X size={24} />
            </button>
            
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">New Community</h2>
              <p className="text-slate-500">Set up your community in seconds.</p>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Name</label>
                <input 
                  required
                  value={newComm.name}
                  onChange={(e) => setNewComm({ ...newComm, name: e.target.value })}
                  placeholder="e.target.community"
                  className="w-full bg-slate-50/50 border border-slate-300/50 rounded-xl p-4 text-slate-900 focus:border-blue-500 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Description</label>
                <textarea 
                  required
                  rows={3}
                  value={newComm.description}
                  onChange={(e) => setNewComm({ ...newComm, description: e.target.value })}
                  placeholder="What is this community about?"
                  className="w-full bg-slate-50/50 border border-slate-300/50 rounded-xl p-4 text-slate-900 focus:border-blue-500 transition-all resize-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Icon (Emoji)</label>
                <input 
                  required
                  value={newComm.icon}
                  onChange={(e) => setNewComm({ ...newComm, icon: e.target.value })}
                  className="w-full bg-slate-50/50 border border-slate-300/50 rounded-xl p-4 text-slate-900 focus:border-blue-500 transition-all"
                />
              </div>
              <button 
                type="submit"
                className="w-full py-4 bg-[color:var(--azix-green)] hover:bg-blue-500 text-slate-900 rounded-xl font-bold text-lg transition-all shadow-lg shadow-blue-600/20"
              >
                Create Community
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
