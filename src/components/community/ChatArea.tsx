import React, { useState, useRef, useEffect } from 'react';
import { useCommunity, type Message } from '../../context/CommunityContext';
import { useAuth } from '../../context/AuthContext';
import { Send, Hash, User, Shield, MoreVertical, Smile, Paperclip, Wallet } from 'lucide-react';
import { supabase } from '../../supabase';
import { formatDistanceToNow } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const ChatArea: React.FC = () => {
  const { 
    selectedCommunity, 
    selectedChannel, 
    messages,
    addMessage
  } = useCommunity();
  const { profile, canAccessCommunity } = useAuth();
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !canAccessCommunity || !profile || !selectedCommunity || !selectedChannel) return;

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: profile.uid,
          sender_name: profile.display_name || profile.address.slice(0, 6),
          text: message,
          timestamp: Date.now(),
          channel_id: selectedChannel.id,
          reactions: {}
        })
        .select()
        .single();

      if (error) throw error;
      if (data) {
        addMessage(data as Message);
      }
      setMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  if (!canAccessCommunity || !selectedCommunity || !selectedChannel || selectedChannel.id === 'articles') return null;

  return (
    <div className="flex-1 flex flex-col bg-white/10">
      {/* Header */}
      <div className="h-14 border-b border-slate-200 flex items-center px-4 justify-between bg-white/50 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <Hash size={20} className="text-slate-500" />
          <h3 className="font-bold">{selectedChannel.name}</h3>
        </div>
        <div className="flex items-center gap-4 text-slate-600">
          <button className="hover:text-slate-900 transition-colors"><User size={20} /></button>
          <button className="hover:text-slate-900 transition-colors"><Shield size={20} /></button>
          <button className="hover:text-slate-900 transition-colors"><MoreVertical size={20} /></button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map((msg, idx) => {
          const isMe = msg.sender_id === profile?.uid;
          const showAvatar = idx === 0 || messages[idx - 1].sender_id !== msg.sender_id;
          return (
            <div key={msg.id} className={cn("flex gap-4 group", !showAvatar && "mt-[-1rem]")}>
              {showAvatar ? (
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-500 font-bold shrink-0">
                  {msg.sender_name && msg.sender_name[0] ? msg.sender_name[0].toUpperCase() : '?'}
                </div>
              ) : (
                <div className="w-10 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                {showAvatar && (
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-[color:var(--azix-green)] hover:underline cursor-pointer">
                      {msg.sender_name}
                    </span>
                    <span className="text-[10px] text-slate-500 uppercase font-medium">
                      {msg.timestamp ? formatDistanceToNow(msg.timestamp) + ' ago' : 'Just now'}
                    </span>
                  </div>
                )}
                <p className="text-slate-700 leading-relaxed break-words">
                  {msg.text}
                </p>
                {msg.transaction && (
                  <div className="mt-2 p-3 bg-slate-50/50 rounded-xl border border-slate-300/50 flex items-center gap-3 max-w-sm">
                    <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500">
                      <Wallet size={20} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-emerald-400">Transaction Sent</div>
                      <div className="text-xs text-slate-500 truncate">{msg.transaction.hash}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white/50">
        <form 
          onSubmit={handleSendMessage}
          className="bg-slate-50/50 rounded-xl border border-slate-300/50 p-2 flex items-center gap-2 focus-within:border-blue-500/50 transition-colors"
        >
          <button type="button" className="p-2 text-slate-500 hover:text-slate-700 transition-colors">
            <Paperclip size={20} />
          </button>
          <input 
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={`Message #${selectedChannel.name}`}
            className="flex-1 bg-transparent border-none focus:ring-0 text-zinc-200 placeholder:text-zinc-600"
          />
          <div className="flex items-center gap-1">
            <button type="button" className="p-2 text-slate-500 hover:text-slate-700 transition-colors">
              <Smile size={20} />
            </button>
            <button 
              type="submit"
              disabled={!message.trim()}
              className="p-2 bg-[color:var(--azix-green)] text-slate-900 rounded-lg hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-[color:var(--azix-green)] transition-colors"
            >
              <Send size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
