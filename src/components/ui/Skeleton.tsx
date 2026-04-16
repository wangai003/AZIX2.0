import React from 'react';

export default function Skeleton() {
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-zinc-800 rounded w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-40 bg-zinc-800 rounded" />
          <div className="h-40 bg-zinc-800 rounded" />
          <div className="h-40 bg-zinc-800 rounded" />
        </div>
        <div className="h-6 bg-zinc-800 rounded w-2/3" />
      </div>
    </div>
  );
}
