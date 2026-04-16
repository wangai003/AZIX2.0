import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ConnectButton } from 'thirdweb/react';
import { client, wallets } from '../../thirdwebClient';

export const AccountSettings: React.FC = () => {
  const { user, profile, linkWalletToProfile } = useAuth();
  const [loading, setLoading] = useState(false);

  const { unlinkWalletFromProfile } = useAuth();

  const handleUnlink = async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      await unlinkWalletFromProfile();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white/30 border border-slate-200 rounded-2xl">
      <h3 className="font-bold mb-4">Account Settings</h3>
      <div className="space-y-4">
        <div>
          <div className="text-xs text-slate-500">User ID</div>
          <div className="font-mono text-sm">{user?.uid}</div>
        </div>

        <div>
          <div className="text-xs text-slate-500">Profile Name</div>
          <div className="font-medium">{profile?.display_name || '—'}</div>
        </div>

        <div>
          <div className="text-xs text-slate-500">Linked Wallet</div>
          <div className="font-medium">{profile?.address || 'No wallet linked'}</div>
        </div>

        <div className="flex items-center gap-4">
          <ConnectButton
            client={client}
            wallets={wallets}
            theme="dark"
            connectButton={{
              className: "bg-[color:var(--azix-green)] hover:bg-blue-500 text-slate-900 font-bold py-2 px-4 rounded-2xl"
            }}
          />
          <button
            onClick={handleUnlink}
            disabled={loading}
            className="bg-slate-50 text-slate-700 px-4 py-2 rounded-2xl"
          >
            Unlink Wallet
          </button>
        </div>
      </div>
    </div>
  );
};
