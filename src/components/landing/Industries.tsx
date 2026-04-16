import React from 'react';
import { Home, MapPin, ShoppingCart, Airplay, Tractor } from 'lucide-react';
import { motion } from 'framer-motion';
import { useScrollAnimation, containerVariants, itemVariants } from '../../hooks/useScrollAnimation';
import { useCursorHover } from '../../hooks/useCursorHover';

const IndustryCard = ({title, desc, icon}:{title:string,desc:string,icon:React.ReactNode}) => {
  const cardHover = useCursorHover('hover');
  return (
  <motion.div
    className="bg-white rounded-xl shadow-sm p-8"
    variants={itemVariants}
    {...cardHover}
  >
    <div className="w-12 h-12 rounded-lg bg-[color:var(--azix-gold)] mb-4 flex items-center justify-center">{icon}</div>
    <h4 className="font-semibold">{title}</h4>
    <p className="text-gray-600 mt-2">{desc}</p>
  </motion.div>
  );
};

export default function Industries(){
  const { ref, controls } = useScrollAnimation();

  return (
    <section ref={ref} className="max-w-7xl mx-auto px-6 py-16">
      <motion.h2
        className="text-3xl font-extrabold text-center"
        initial="hidden"
        animate={controls}
        variants={itemVariants}
      >
        Industries We Support
      </motion.h2>
      <motion.div
        className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mt-8"
        initial="hidden"
        animate={controls}
        variants={containerVariants}
      >
        <IndustryCard icon={<Home size={18} />} title="Construction" desc="Secure milestone payments for contractors and building projects." />
        <IndustryCard icon={<Home size={18} />} title="Real Estate" desc="Protect land deposits and property purchases with escrow." />
        <IndustryCard icon={<Tractor size={18} />} title="Agriculture" desc="Safely purchase agricultural products from verified farmers." />
        <IndustryCard icon={<Airplay size={18} />} title="Tourism" desc="Book tours and travel experiences with payment protection." />
        <IndustryCard icon={<ShoppingCart size={18} />} title="Retail" desc="Purchase groceries, supplies, and goods for family back home." />
      </motion.div>
    </section>
  );
}
