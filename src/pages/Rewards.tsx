import React from 'react';
import ErrorBoundary from '../components/ui/ErrorBoundary';
import MiningWidget from '../components/mining/MiningWidget';

export default function RewardsPage() {
  return (
    <div className="p-6 bg-white rounded-xl">
      <h2 className="text-2xl font-bold mb-4">Rewards</h2>
      <p className="text-slate-600 mb-4">Claim your mining rewards here.</p>
      <ErrorBoundary>
        <MiningWidget />
      </ErrorBoundary>
    </div>
  );
}
