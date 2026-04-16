import React, { createContext, useContext, useState, useEffect } from 'react';
import { useActiveAccount } from "thirdweb/react";
import { supabase, type Database } from '../supabase';
import { useAuth } from './AuthContext';

export interface Community {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  owner_id: string;
  members: string[];
  roles: { admin: string[]; moderator: string[] } | null;
  categories: { id: string; name: string; channelIds: string[] }[] | null;
  created_at: number;
  memberCount?: number;
}

export interface Channel {
  id: string;
  community_id: string;
  name: string;
  type: 'text' | 'voice';
}

export interface Message {
  id: string;
  sender_id: string;
  sender_name: string;
  text: string;
  timestamp: number;
  channel_id: string | null;
  receiver_id: string | null;
  reactions: Record<string, string[]> | null;
  transaction: any | null;
}

interface CommunityContextType {
  activeTab: 'communities' | 'dms' | 'discover';
  setActiveTab: (tab: 'communities' | 'dms' | 'discover') => void;
  communities: Community[];
  selectedCommunity: Community | null;
  setSelectedCommunity: (community: Community | null) => void;
  channels: Channel[];
  selectedChannel: Channel | null;
  setSelectedChannel: (channel: Channel | null) => void;
  messages: Message[];
  addMessage: (message: Message) => void;
  loading: boolean;
}

const CommunityContext = createContext<CommunityContextType | undefined>(undefined);

export const useCommunity = () => {
  const context = useContext(CommunityContext);
  if (!context) throw new Error('useCommunity must be used within a CommunityProvider');
  return context;
};

export const CommunityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, isConfigured, loading: authLoading, canAccessCommunity } = useAuth();
  const [activeTab, setActiveTab] = useState<'communities' | 'dms' | 'discover'>('communities');
  const [communities, setCommunities] = useState<Community[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState<Community | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  const addMessage = (message: Message) => {
    setMessages((prevMessages) =>
      prevMessages.some((msg) => msg.id === message.id)
        ? prevMessages
        : [...prevMessages, message]
    );
  };

  // Load user's communities with realtime
  useEffect(() => {
    // If Supabase not configured, stop loading
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    // If auth is still loading, keep community loading true (wait for auth)
    if (authLoading) {
      return;
    }

    // If auth is complete but no access to community, stop loading
    if (!canAccessCommunity) {
      setLoading(false);
      return;
    }

    // Safety timeout: force stop loading after 15s
    const safetyTimer = setTimeout(() => {
      console.warn("Community loading timeout - forcing load complete");
      setLoading(false);
    }, 15000);

    const fetchCommunities = async () => {
      if (!profile) return;
      try {
        const { data, error } = await supabase
          .from('communities')
          .select('*')
          .contains('members', [profile.address]);

        if (error) throw error;

        if (data) {
          const comms = data.map(c => ({ 
            ...c, 
            memberCount: c.members?.length || 0 
          })) as Community[];
          setCommunities(comms);
          if (!selectedCommunity && comms.length > 0) {
            setSelectedCommunity(comms[0]);
          }
        }
      } catch (err) {
        console.error("Error loading communities:", err);
      } finally {
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    };

    if (profile) fetchCommunities();

    // Realtime subscription for communities
    const channel = supabase
      .channel('communities-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'communities' },
        (payload) => {
          // Refresh communities list on any change
          fetchCommunities();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      clearTimeout(safetyTimer);
    };
  }, [profile?.address, isConfigured, authLoading, canAccessCommunity]);

  // Load channels for selected community with realtime
  useEffect(() => {
    if (!isConfigured || !selectedCommunity) {
      setChannels([]);
      setSelectedChannel(null);
      return;
    }

    // Initial fetch
    const fetchChannels = async () => {
      const { data, error } = await supabase
        .from('channels')
        .select('*')
        .eq('community_id', selectedCommunity.id);

      if (error) {
        console.error("Error loading channels:", error);
        return;
      }

      if (data) {
        const chans = data as Channel[];
        setChannels(chans);
        if (!selectedChannel && chans.length > 0) {
          setSelectedChannel(chans[0]);
        }
      }
    };

    fetchChannels();

    // Realtime for channels
    const channel = supabase
      .channel(`channels-${selectedCommunity.id}`)
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'channels',
          filter: `community_id=eq.${selectedCommunity.id}`
        },
        (payload) => {
          // Refresh channels
          fetchChannels();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedCommunity, isConfigured]);

  // Load messages for selected channel with realtime
  useEffect(() => {
    if (!isConfigured || !selectedCommunity || !selectedChannel || selectedChannel.id === 'articles') {
      setMessages([]);
      return;
    }

    // Initial fetch
    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('channel_id', selectedChannel.id)
        .order('timestamp', { ascending: true })
        .limit(100);

      if (error) {
        console.error("Error loading messages:", error);
        return;
      }

      if (data) {
        setMessages(data as Message[]);
      }
    };

    fetchMessages();

    // Realtime for messages
    const channel = supabase
      .channel(`messages-${selectedChannel.id}`)
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `channel_id=eq.${selectedChannel.id}`
        },
        (payload) => {
          const newMessage = payload.new as Message;
          setMessages(prev =>
            prev.some((msg) => msg.id === newMessage.id)
              ? prev
              : [...prev, newMessage]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedCommunity, selectedChannel, isConfigured]);

  return (
    <CommunityContext.Provider value={{
      activeTab,
      setActiveTab,
      communities,
      selectedCommunity,
      setSelectedCommunity,
      channels,
      selectedChannel,
      setSelectedChannel,
      messages,
      addMessage,
      loading
    }}>
      {children}
    </CommunityContext.Provider>
  );
};
