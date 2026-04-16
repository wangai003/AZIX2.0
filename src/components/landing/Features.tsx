import React from 'react';
import { CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useScrollAnimation, containerVariants, itemVariants } from '../../hooks/useScrollAnimation';
import { useCursorHover } from '../../hooks/useCursorHover';

const FeatureCard = ({title, children}:{title:string, children:React.ReactNode}) => {
  const cardHover = useCursorHover('hover');
  return (
  <motion.div
    className="bg-white rounded-xl shadow-sm p-8 text-center"
    variants={itemVariants}
    {...cardHover}
  >
    <div className="w-12 h-12 mx-auto rounded-full bg-[color:var(--azix-gold)] flex items-center justify-center mb-4"><CheckCircle size={18} className="text-white" /></div>
    <h3 className="font-semibold text-lg mb-2">{title}</h3>
    <p className="text-gray-600 text-sm">{children}</p>
  </motion.div>
  );
};

export default function Features(){
  const { ref, controls } = useScrollAnimation();

  return (
    <section ref={ref} className="max-w-7xl mx-auto px-6 py-16">
      <motion.h2
        className="text-3xl font-extrabold text-center"
        initial="hidden"
        animate={controls}
        variants={itemVariants}
      >
        The Risk of Doing Business From Abroad
      </motion.h2>
      <motion.p
        className="text-center text-gray-600 max-w-2xl mx-auto mt-4"
        initial="hidden"
        animate={controls}
        variants={itemVariants}
        transition={{ delay: 0.1 }}
      >
        Every year millions of people in the diaspora send money home to build houses, buy land, invest in businesses, book travel experiences, or support family.
      </motion.p>

      <motion.div
        className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-10"
        initial="hidden"
        animate={controls}
        variants={containerVariants}
      >
        <FeatureCard title="Contractor Fraud">Unfinished construction projects</FeatureCard>
        <FeatureCard title="Land Fraud">Duplicate land sales and disputes</FeatureCard>
        <FeatureCard title="Travel Scams">Fake or unreliable tour operators</FeatureCard>
        <FeatureCard title="Delivery Issues">Goods never arriving or substituted</FeatureCard>
      </motion.div>
    </section>
  );
}
