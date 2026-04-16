import React from 'react';
import Hero from './Hero';
import Features from './Features';
import Stats from './Stats';
import BigStatsBanner from './BigStatsBanner';
import MetricsBanner from './MetricsBanner';
import HowItWorks from './HowItWorks';
import Testimonials from './Testimonials';
import CTASection from './CTASection';
import DarkFeatures from './DarkFeatures';
import Industries from './Industries';
import FeeComparison from './FeeComparison';
import WalletShowcase from './WalletShowcase';

export default function LandingPage(){
  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="https://files.catbox.moe/anonp3.png" alt="AZIX" className="h-10 w-auto object-contain" />
            <span className="text-xl font-extrabold text-[color:var(--azix-green)] tracking-tight">AZIX</span>
          </div>
          <a href="/login" className="bg-[color:var(--azix-green)] text-white px-5 py-2 rounded-full font-semibold text-sm hover:bg-[color:var(--azix-green-dark)] transition-colors">Get Started</a>
        </div>
      </nav>
      <Hero />
      <BigStatsBanner />
      <Features />
      <MetricsBanner />
      <section className="py-8" />
      <HowItWorks />
      <FeeComparison />
      <WalletShowcase />
      <Industries />
      <Stats />
      <Testimonials />
      <DarkFeatures />

      <section className="py-16 bg-[color:var(--azix-green)] text-white">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-extrabold">Introducing Secure Diaspora Commerce</h2>
          <p className="mt-4 max-w-2xl mx-auto text-lg">Azix is a secure escrow marketplace that protects cross-border transactions between diaspora buyers and verified African businesses.</p>
        </div>
      </section>

      <CTASection />
    </div>
  );
}
