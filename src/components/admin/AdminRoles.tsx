import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabase';

export const AdminRoles: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('users')
        .select('uid, address, display_name, role')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) throw error;
      setUsers(data || []);
    } catch (err: any) {
      console.error('Error fetching users for admin:', err);
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const updateRole = async (uid: string, role: string | null) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({ role })
        .eq('uid', uid);

      if (error) throw error;
      setUsers(prev => prev.map(u => u.uid === uid ? { ...u, role } : u));
    } catch (err) {
      console.error('Failed to update role', err);
      setError('Failed to update role');
    }
  };

  if (loading) return <div className="p-6">Loading users...</div>;

  return (
    <div className="p-6 bg-white/30 border border-slate-200 rounded-2xl">
      <h3 className="font-bold mb-4">Admin — User Roles</h3>
      {error && <div className="text-red-500 mb-4">{error}</div>}
      <div className="space-y-3 max-h-[400px] overflow-y-auto">
        {users.map(u => (
          <div key={u.uid} className="flex items-center justify-between bg-white/50 p-3 rounded-lg">
            <div>
              <div className="font-bold">{u.display_name || u.address}</div>
              <div className="text-xs text-slate-500">{u.address}</div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={u.role || ''}
                onChange={(e) => updateRole(u.uid, e.target.value || null)}
                className="bg-slate-50 border border-slate-300 rounded-lg p-2"
              >
                <option value="">none</option>
                <option value="moderator">moderator</option>
                <option value="admin">admin</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
