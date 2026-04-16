import React from 'react';
import { useCommunity } from '../../context/CommunityContext';
import { useAuth } from '../../context/AuthContext';
import { MessageSquare, Plus, Compass } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CommunitySidebar: React.FC = () => {
  const { 
    activeTab, 
    setActiveTab, 
    communities, 
    selectedCommunity, 
    setSelectedCommunity 
  } = useCommunity();
  const { profile } = useAuth();

  if (!profile) return null;

  return (
    <div className="w-20 bg-white/50 border-r border-slate-200 flex flex-col items-center py-6 gap-4">
      <button 
        onClick={() => setActiveTab('dms')}
        className={cn(
          "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200",
          activeTab === 'dms' ? "bg-[color:var(--azix-green)] text-slate-900" : "bg-slate-50 text-slate-600 hover:bg-zinc-700"
        )}
      >
        <MessageSquare size={24} />
      </button>
      
      <div className="w-8 h-[2px] bg-slate-50 rounded-full" />

      {communities.map(community => (
        <button
          key={community.id}
          onClick={() => {
            setActiveTab('communities');
            setSelectedCommunity(community);
          }}
          className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center font-bold transition-all duration-200 overflow-hidden relative group",
            selectedCommunity?.id === community.id && activeTab === 'communities' 
              ? "bg-[color:var(--azix-green)] text-slate-900 rounded-xl" 
              : "bg-slate-50 text-slate-600 hover:bg-[color:var(--azix-green)] hover:text-slate-900 hover:rounded-xl"
          )}
        >
          {community.icon}
          {selectedCommunity?.id === community.id && activeTab === 'communities' && (
            <div className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-white rounded-r-full" />
          )}
        </button>
      ))}

      <button 
        onClick={() => setActiveTab('discover')}
        className={cn(
          "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200",
          activeTab === 'discover' ? "bg-emerald-600 text-slate-900" : "bg-slate-50 text-emerald-500 hover:bg-emerald-600 hover:text-slate-900"
        )}
      >
        <Compass size={24} />
      </button>
    </div>
  );
};
