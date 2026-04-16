import React from 'react';
import { Star } from 'lucide-react';

const Row = ({left, right, highlight}:{left:string,right:string,highlight?:boolean}) => (
  <div className={`flex justify-between items-center py-4 ${highlight? 'font-bold' : 'text-gray-700'}`}>
    <div className="flex items-center gap-3"><Star size={16} className="text-[color:var(--azix-green)]" />{left}</div>
    <div className={highlight? 'text-[color:var(--azix-gold)]' : 'text-gray-600'}>{right}</div>
  </div>
);

export default function FeeComparison(){
  return (
    <section className="max-w-4xl mx-auto px-6 py-16">
      <h2 className="text-3xl font-extrabold text-center">Lower Fees. More Money Delivered.</h2>
      <p className="text-center text-gray-600 mt-4">Stop losing your hard-earned money to exorbitant international transfer fees.</p>

      <div className="mt-8 bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="p-6 border-b">
          <div className="flex justify-between text-sm uppercase text-gray-500 font-semibold">
            <div>Payment Method</div>
            <div>Typical Cost</div>
          </div>
        </div>
        <div className="p-6">
          <Row left="Bank Wire" right="5% - 10%" />
          <hr />
          <Row left="Remittance Services" right="6% - 9%" />
          <hr />
          <Row left="Online Payment Platforms" right="3% - 7%" />
          <hr />
          <Row left="Legal Escrow Services" right="5% - 12%" />
        </div>
        <div className="bg-[color:var(--azix-green)] text-white p-6 flex justify-between items-center rounded-b-2xl">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">⭐</div>
            <div className="font-semibold">Azix Escrow</div>
          </div>
          <div className="font-bold text-[color:var(--azix-gold)]">1% - 2.5%</div>
        </div>
      </div>
    </section>
  );
}
