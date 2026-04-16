import React, { useState, useEffect } from 'react';
import { useCommunity } from '../../context/CommunityContext';
import { useAuth } from '../../context/AuthContext';
import { supabase, type Database } from '../../supabase';
import { FileText, Heart, MessageCircle, Share2, Lock, Unlock, Plus, Send, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Article {
  id: string;
  author_id: string;
  author_name: string;
  title: string;
  content: string;
  community_id: string;
  is_monetized: boolean;
  price: string | null;
  timestamp: number;
}

export const ArticleFeed: React.FC = () => {
  const { selectedCommunity, selectedChannel } = useCommunity();
  const { profile, canAccessCommunity } = useAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newArticle, setNewArticle] = useState({ title: '', content: '', price: '' });

  useEffect(() => {
    if (!canAccessCommunity || !selectedCommunity || selectedChannel?.id !== 'articles') return;

    // Initial fetch
    const fetchArticles = async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('community_id', selectedCommunity.id)
        .order('timestamp', { ascending: false });

      if (error) {
        console.error("Error fetching articles:", error);
        return;
      }

      if (data) {
        setArticles(data as Article[]);
      }
    };

    fetchArticles();

    // Realtime subscription
    const channel = supabase
      .channel(`articles-${selectedCommunity.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'articles',
          filter: `community_id=eq.${selectedCommunity.id}`
        },
        (payload) => {
          const newArticle = payload.new as Article;
          setArticles(prev => {
            const updated = prev.filter(a => a.id !== newArticle.id);
            return [newArticle, ...updated];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedCommunity, selectedChannel]);

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAccessCommunity || !profile || !selectedCommunity) return;

    try {
      const { error } = await supabase
        .from('articles')
        .insert({
          title: newArticle.title,
          content: newArticle.content,
          author_id: profile.uid,
          author_name: profile.display_name || (profile.address || profile.uid).slice(0, 6),
          community_id: selectedCommunity.id,
          is_monetized: !!newArticle.price && parseFloat(newArticle.price) > 0,
          price: newArticle.price || null,
          timestamp: Date.now()
        });

      if (error) throw error;

      setShowCreate(false);
      setNewArticle({ title: '', content: '', price: '' });
    } catch (error) {
      console.error('Error creating article:', error);
    }
  };

  if (selectedChannel?.id !== 'articles') return null;

  return (
    <div className="flex-1 flex flex-col bg-white/10 overflow-y-auto">
      <div className="max-w-3xl mx-auto w-full p-6 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Community Feed</h2>
            <p className="text-slate-500 mt-1">Latest updates and articles from {selectedCommunity?.name}</p>
          </div>
          <button 
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[color:var(--azix-green)] hover:bg-blue-500 rounded-xl transition-colors font-bold"
          >
            <Plus size={20} />
            Write Article
          </button>
        </div>

        {articles.map(article => (
          <div key={article.id} className="bg-white/50 border border-slate-200/50 rounded-2xl p-6 space-y-4 hover:border-slate-300/50 transition-all group">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center font-bold text-slate-500">
                  {article.author_name[0].toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-zinc-200">{article.author_name}</div>
                  <div className="text-xs text-slate-500">
                    {article.timestamp ? formatDistanceToNow(article.timestamp) + ' ago' : 'Just now'}
                  </div>
                </div>
              </div>
              {article.is_monetized && article.price && (
                <div className="flex items-center gap-1 px-3 py-1 bg-amber-500/10 text-amber-500 rounded-full text-xs font-bold border border-amber-500/20">
                  <Lock size={12} />
                  {article.price} ETH to Unlock
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-slate-900 group-hover:text-[color:var(--azix-green)] transition-colors cursor-pointer">
                {article.title}
              </h3>
              <p className="text-slate-600 leading-relaxed line-clamp-3">
                {article.content}
              </p>
            </div>

            <div className="flex items-center gap-6 pt-4 border-t border-slate-200/50">
              <button className="flex items-center gap-2 text-slate-500 hover:text-red-500 transition-colors">
                <Heart size={20} />
                <span className="text-sm font-medium">0</span>
              </button>
              <button className="flex items-center gap-2 text-slate-500 hover:text-[color:var(--azix-green)] transition-colors">
                <MessageCircle size={20} />
                <span className="text-sm font-medium">0</span>
              </button>
              <button className="flex items-center gap-2 text-slate-500 hover:text-emerald-500 transition-colors ml-auto">
                <Share2 size={20} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-3xl p-8 space-y-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setShowCreate(false)}
              className="absolute top-6 right-6 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <X size={24} />
            </button>
            
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Create Article</h2>
              <p className="text-slate-500">Share your thoughts with the community.</p>
            </div>

            <form onSubmit={handleCreateArticle} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Title</label>
                <input 
                  required
                  value={newArticle.title}
                  onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })}
                  placeholder="Enter a catchy title..."
                  className="w-full bg-slate-50/50 border border-slate-300/50 rounded-xl p-4 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Content</label>
                <textarea 
                  required
                  rows={6}
                  value={newArticle.content}
                  onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })}
                  placeholder="Write your article content here..."
                  className="w-full bg-slate-50/50 border border-slate-300/50 rounded-xl p-4 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 uppercase tracking-wider">Monetization (Optional)</label>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">ETH</div>
                    <input 
                      type="number"
                      step="0.001"
                      value={newArticle.price}
                      onChange={(e) => setNewArticle({ ...newArticle, price: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-slate-50/50 border border-slate-300/50 rounded-xl p-4 pl-14 text-slate-900 focus:border-blue-500 transition-all"
                    />
                  </div>
                  <div className="text-xs text-slate-500 max-w-[200px]">
                    Set a price to lock this article. Users will need to pay to read the full content.
                  </div>
                </div>
              </div>
              <button 
                type="submit"
                className="w-full py-4 bg-[color:var(--azix-green)] hover:bg-blue-500 text-slate-900 rounded-xl font-bold text-lg transition-all shadow-lg shadow-blue-600/20"
              >
                Publish Article
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
