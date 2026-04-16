import React from 'react';
import { useCommunity } from '../../context/CommunityContext';
import { Hash, FileText, Plus, Search } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const ChannelList: React.FC = () => {
  const { 
    activeTab, 
    selectedCommunity, 
    channels, 
    selectedChannel, 
    setSelectedChannel 
  } = useCommunity();

  if (activeTab !== 'communities' || !selectedCommunity) return null;

  return (
    <div className="w-64 bg-white/30 border-r border-slate-200 flex flex-col">
      <div className="p-4 border-slate-200 flex items-center justify-between">
        <h2 className="font-bold text-lg truncate">
          {selectedCommunity.name}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        <div className="px-2 py-2 text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
          <span>Text Channels</span>
          <Plus size={14} className="cursor-pointer hover:text-slate-900 transition-colors" />
        </div>
        
        {channels.map(channel => (
          <button
            key={channel.id}
            onClick={() => setSelectedChannel(channel)}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors",
              selectedChannel?.id === channel.id ? "bg-slate-50 text-slate-900" : "text-slate-600 hover:bg-slate-50/50 hover:text-zinc-200"
            )}
          >
            <Hash size={18} className="text-slate-500" />
            <span className="font-medium">{channel.name}</span>
          </button>
        ))}
        
        <div className="mt-6 px-2 py-2 text-xs font-bold text-slate-500 uppercase tracking-wider">Articles</div>
        <button
          onClick={() => setSelectedChannel({ id: 'articles', name: 'Articles', type: 'text' })}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors",
            selectedChannel?.id === 'articles' ? "bg-slate-50 text-slate-900" : "text-slate-600 hover:bg-slate-50/50 hover:text-zinc-200"
          )}
        >
          <FileText size={18} className="text-slate-500" />
          <span className="font-medium">Community Feed</span>
        </button>
      </div>
    </div>
  );
};
