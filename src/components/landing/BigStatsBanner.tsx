import React from 'react';

export default function BigStatsBanner(){
  return (
    <section className="max-w-7xl mx-auto px-6 py-12">
      <div className="bg-[color:var(--azix-green)] text-white rounded-3xl p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-center shadow-lg" style={{backgroundImage:'linear-gradient(180deg, rgba(0,0,0,0.03), rgba(0,0,0,0.06))'}}>
        <div className="text-center md:text-left">
          <div className="text-4xl font-extrabold">$98B+</div>
          <div className="text-sm uppercase tracking-wider mt-2">in remittances to Africa annually</div>
        </div>
        <div className="text-center">
          <div className="text-4xl font-extrabold">8% - 10%</div>
          <div className="text-sm uppercase tracking-wider mt-2">average cross-border payment fees</div>
        </div>
        <div className="text-center md:text-right">
          <div className="text-4xl font-extrabold">#1 Risk</div>
          <div className="text-sm uppercase tracking-wider mt-2">diaspora property transaction fraud</div>
        </div>
      </div>
    </section>
  );
}
