import React from 'react';

export default function MetricsBanner(){
  return (
    <section className="max-w-7xl mx-auto px-6 py-8">
      <div className="bg-white rounded-3xl p-8 shadow-lg grid grid-cols-1 md:grid-cols-4 gap-6 text-center">
        <div>
          <div className="text-3xl font-extrabold text-[color:var(--azix-green)]">8,500+</div>
          <div className="text-sm text-gray-500">REGISTERED USERS</div>
        </div>
        <div>
          <div className="text-3xl font-extrabold text-[color:var(--azix-green)]">420+</div>
          <div className="text-sm text-gray-500">VERIFIED VENDORS</div>
        </div>
        <div>
          <div className="text-3xl font-extrabold text-[color:var(--azix-green)]">$3.2M+</div>
          <div className="text-sm text-gray-500">ESCROW TRANSACTIONS</div>
        </div>
        <div>
          <div className="text-3xl font-extrabold text-[color:var(--azix-green)]">12</div>
          <div className="text-sm text-gray-500">COUNTRIES CONNECTED</div>
        </div>
      </div>
    </section>
  );
}
