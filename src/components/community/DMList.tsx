import React, { useState, useEffect } from 'react';
import { useCommunity } from '../../context/CommunityContext';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../supabase';
import { Search, User, MessageSquare, Send, X, MoreVertical, Smile, Paperclip } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Conversation {
  id: string;
  participants: string[];
  last_message?: string;
  last_timestamp?: number;
  unread_count?: Record<string, number>;
}

interface UserProfile {
  address: string;
  display_name: string;
  photo_url?: string;
  status?: 'online' | 'offline';
}

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  text: string;
  timestamp: number;
}

export const DMList: React.FC = () => {
  const { activeTab } = useCommunity();
  const { profile, canAccessCommunity } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);

  useEffect(() => {
    if (activeTab !== 'dms' || !canAccessCommunity || !profile) return;

    // Fetch conversations
    const fetchConversations = async () => {
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .contains('participants', [profile.address])
        .order('last_timestamp', { ascending: false });

      if (error) {
        console.error("Error fetching conversations:", error);
        return;
      }

      if (data) {
        setConversations(data as Conversation[]);
      }
    };

    fetchConversations();

    // Realtime for conversations
    const channel = supabase
      .channel('conversations-channel')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `participants=cs.{${profile.address}}`
        },
        (payload) => {
          const newConv = payload.new as Conversation;
          setConversations(prev => {
            const updated = prev.filter(c => c.id !== newConv.id);
            return [newConv, ...updated];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeTab, profile?.address]);

  useEffect(() => {
    if (!selectedConv) {
      setMessages([]);
      return;
    }

    // Fetch messages
    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('conversation_messages')
        .select('*')
        .eq('conversation_id', selectedConv.id)
        .order('timestamp', { ascending: true })
        .limit(50);

      if (error) {
        console.error("Error fetching messages:", error);
        return;
      }

      if (data) {
        setMessages(data as Message[]);
      }
    };

    fetchMessages();

    // Realtime for messages
    const channel = supabase
      .channel(`messages-${selectedConv.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'conversation_messages',
          filter: `conversation_id=eq.${selectedConv.id}`
        },
        (payload) => {
          setMessages(prev => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConv]);

  const handleSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const queryStr = e.target.value;
    setSearchQuery(queryStr);
    if (queryStr.length < 3) {
      setSearchResults([]);
      return;
    }

    const { data, error } = await supabase
      .from('users')
      .select('address, display_name, photo_url')
      .ilike('display_name', `%${queryStr}%`)
      .limit(5);

    if (error) {
      console.error("Error searching users:", error);
      return;
    }

    setSearchResults(data as UserProfile[]);
  };

  const startConversation = async (otherUser: UserProfile) => {
    if (!canAccessCommunity || !profile) return;
    
    // Check if conversation already exists
    const existing = conversations.find(c => c.participants.includes(otherUser.address));
    if (existing) {
      setSelectedConv(existing);
      setSearchQuery('');
      setSearchResults([]);
      return;
    }

    try {
      const myId = profile.address || profile.uid;
      const { data: newConv, error } = await supabase
        .from('conversations')
        .insert({
          participants: [myId, otherUser.address],
          last_timestamp: Date.now(),
          unread_count: { [myId]: 0, [otherUser.address]: 0 }
        })
        .select()
        .single();

      if (error) throw error;
      setSelectedConv(newConv as Conversation);
      setSearchQuery('');
      setSearchResults([]);
    } catch (error) {
      console.error('Error starting conversation:', error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAccessCommunity || !newMessage.trim() || !selectedConv || !profile) return;

    try {
      const { error } = await supabase
        .from('conversation_messages')
        .insert({
          conversation_id: selectedConv.id,
          sender_id: profile.uid,
          text: newMessage,
          timestamp: Date.now()
        });

      if (error) throw error;

      // Update conversation's last message
      await supabase
        .from('conversations')
        .update({
          last_message: newMessage,
          last_timestamp: Date.now()
        })
        .eq('id', selectedConv.id);

      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  if (activeTab !== 'dms') return null;

  return (
    <div className="flex-1 flex bg-white/10">
      {/* Sidebar */}
      <div className="w-64 bg-white/30 border-r border-slate-200 flex flex-col">
        <div className="p-4 space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              value={searchQuery}
              onChange={handleSearch}
              placeholder="Find a friend..."
              className="w-full bg-slate-50/50 border border-slate-300/50 rounded-lg py-2 pl-10 pr-4 text-sm focus:border-blue-500 transition-all"
            />
            {searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-slate-50 border border-slate-300 rounded-xl shadow-2xl z-50 overflow-hidden">
                {searchResults.map(user => (
                  <button
                    key={user.address}
                    onClick={() => startConversation(user)}
                    className="w-full flex items-center gap-3 p-3 hover:bg-zinc-700 transition-colors text-left"
                  >
                    <div className="w-8 h-8 rounded-full bg-zinc-600 flex items-center justify-center font-bold text-xs">
                      {user.display_name[0].toUpperCase()}
                    </div>
                    <span className="font-medium text-sm">{user.display_name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <div className="px-2 py-2 text-xs font-bold text-slate-500 uppercase tracking-wider">Direct Messages</div>
          {conversations.map(conv => {
            const otherParticipant = conv.participants.find(p => p !== profile?.address) || 'Unknown';
            return (
              <button
                key={conv.id}
                onClick={() => setSelectedConv(conv)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors group",
                  selectedConv?.id === conv.id ? "bg-slate-50 text-slate-900" : "text-slate-600 hover:bg-slate-50/50 hover:text-zinc-200"
                )}
              >
                <div className="relative">
                  <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center font-bold text-xs">
                    {otherParticipant[0].toUpperCase()}
                  </div>
                  <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-zinc-500 rounded-full border-2 border-zinc-900" />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="font-medium text-sm truncate">{otherParticipant}</div>
                  <div className="text-xs text-slate-500 truncate">{conv.last_message || 'No messages yet'}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedConv ? (
          <>
            <div className="h-14 border-b border-slate-200 flex items-center px-4 justify-between bg-white/50 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center font-bold text-xs">
                  {selectedConv.participants.find(p => p !== profile?.address)?.[0].toUpperCase()}
                </div>
                <h3 className="font-bold">{selectedConv.participants.find(p => p !== profile?.address)}</h3>
              </div>
              <div className="flex items-center gap-4 text-slate-600">
                <button className="hover:text-slate-900 transition-colors"><MoreVertical size={20} /></button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, idx) => {
                const isMe = msg.sender_id === profile?.uid;
                return (
                  <div key={msg.id} className={cn("flex gap-3", isMe ? "flex-row-reverse" : "flex-row")}>
                    <div className={cn(
                      "max-w-[70%] p-3 rounded-2xl text-sm leading-relaxed",
                      isMe ? "bg-[color:var(--azix-green)] text-slate-900 rounded-tr-none" : "bg-slate-50 text-zinc-200 rounded-tl-none"
                    )}>
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 bg-white/50">
              <form 
                onSubmit={handleSendMessage}
                className="bg-slate-50/50 rounded-xl border border-slate-300/50 p-2 flex items-center gap-2 focus-within:border-blue-500/50 transition-colors"
              >
                <button type="button" className="p-2 text-slate-500 hover:text-slate-700 transition-colors">
                  <Paperclip size={20} />
                </button>
                <input 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Message..."
                  className="flex-1 bg-transparent border-none focus:ring-0 text-zinc-200 placeholder:text-zinc-600"
                />
                <button 
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="p-2 bg-[color:var(--azix-green)] text-slate-900 rounded-lg hover:bg-blue-500 disabled:opacity-50 transition-colors"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-4">
            <div className="w-20 h-20 rounded-full bg-slate-50/50 flex items-center justify-center text-zinc-700">
              <MessageSquare size={40} />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold text-slate-700">Your Direct Messages</h3>
              <p className="text-sm">Select a conversation or find a friend to start chatting.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
