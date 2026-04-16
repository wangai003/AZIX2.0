import React from 'react';
import { Lock, ShieldCheck, TrendingUp, CreditCard } from 'lucide-react';

const DarkCard = ({icon, title, desc}:{icon:React.ReactNode,title:string,desc:string}) => (
  <div className="bg-[color:var(--azix-green-dark)] bg-opacity-90 text-white rounded-xl p-8 shadow-inner border border-white/6">
    <div className="text-2xl mb-3">{icon}</div>
    <h4 className="font-semibold text-lg mb-2">{title}</h4>
    <p className="text-white/80">{desc}</p>
  </div>
);

export default function DarkFeatures(){
  return (
    <section className="py-16 bg-[color:var(--azix-green)] text-white">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-3xl font-extrabold text-center">Built for Secure Global Transactions</h2>
        <p className="text-center text-white/80 mt-4 max-w-2xl mx-auto">Azix is designed to protect both buyers and vendors when doing business across borders. Every transaction on the platform is secured with advanced payment protection systems that ensure funds are handled safely and transparently.</p>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <DarkCard icon={<Lock size={28} />} title="Escrow Payment Protection" desc="Payments are securely held until the buyer confirms the service or delivery has been completed successfully." />
          <DarkCard icon={<ShieldCheck size={28} />} title="Verified Vendors" desc="Businesses on Azix go through strict identity and business verification before they are listed on the platform." />
          <DarkCard icon={<TrendingUp size={28} />} title="Transparent Tracking" desc="Both buyers and vendors can track every stage of a transaction from initial payment to final completion." />
          <DarkCard icon={<CreditCard size={28} />} title="Secure Processing" desc="Azix uses trusted global payment infrastructure and blockchain finality to process transactions efficiently." />
        </div>
      </div>
    </section>
  );
}
