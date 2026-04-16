import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';

const ProfileSetup: React.FC = () => {
  const { user, profile, upsertProfile } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateUniqueUsername = (baseName: string): string => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000); // 4-digit random number
    return `${baseName.trim()}${randomDigits}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Please enter a display name');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // Generate unique username with 4 random digits
      const uniqueUsername = generateUniqueUsername(displayName);
      
      const updated = await upsertProfile({ display_name: uniqueUsername });
      if (!updated) {
        setError('Failed to update profile');
      }
      // Profile completion will be handled by AuthContext
    } catch (err) {
      console.error('Profile setup error:', err);
      setError('Username already taken. Please try a different name.');
    } finally {
      setLoading(false);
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
          <h1 className="text-4xl font-bold tracking-tight">Complete Your Profile</h1>
          <p className="text-slate-500 text-lg">Choose a base username - we'll add 4 random digits to make it unique.</p>
        </div>

        <div className="bg-slate-100/50 border border-slate-200 p-8 rounded-3xl backdrop-blur-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-left">
              <label htmlFor="displayName" className="block text-sm font-medium text-slate-700 mb-2">
                Base Username
              </label>
              <input
                id="displayName"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your base username"
                className="w-full p-3 rounded-xl bg-slate-100 border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                disabled={loading}
                maxLength={20}
              />
              <p className="text-xs text-slate-500 mt-1">
                Your final username will be: {displayName.trim() || 'username'}XXXX
              </p>
            </div>
            {error && (
              <div className="text-red-500 text-sm">{error}</div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[color:var(--azix-green)] hover:bg-blue-500 text-slate-900 font-bold py-3 px-4 rounded-xl disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Continue'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default ProfileSetup;