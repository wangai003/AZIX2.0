import React from 'react';
import { Phone, Lock, Star } from 'lucide-react';
import heroMock from './images /azixmock.png';

export default function WalletShowcase(){
  return (
    <section className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-[60%_40%] gap-10 items-center">
      <div className="flex justify-center md:justify-start w-full">
        <img
          src={heroMock}
          alt="Azix app mockup"
          className="w-full max-w-none h-auto object-contain"
        />
      </div>
      <div>
        <h3 className="text-3xl font-extrabold">One Wallet. Two Powerful Functions.</h3>
        <p className="text-gray-600 mt-4">Our streamlined application gives you the flexibility to handle both peer-to-peer transfers and secure commercial transactions from a single unified interface.</p>

        <div className="mt-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center"></div>
            <div>
              <h4 className="font-semibold">Send Money Instantly</h4>
              <p className="text-gray-600">Transfer funds directly to friends and family with sub-second finality and near-zero fees.</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-green-50 flex items-center justify-center"></div>
            <div>
              <h4 className="font-semibold">Secure Escrow Payments</h4>
              <p className="text-gray-600">Pay verified vendors using our cryptographic escrow contracts with full transaction protection and milestone tracking.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
