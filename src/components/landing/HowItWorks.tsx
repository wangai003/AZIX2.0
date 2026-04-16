import React from 'react';
import { motion } from 'framer-motion';
import { useScrollAnimation, containerVariants, itemVariants } from '../../hooks/useScrollAnimation';
import { useCursorHover } from '../../hooks/useCursorHover';

const Step = ({n, title, desc}:{n:string,title:string,desc:string}) => {
  const cardHover = useCursorHover('hover');
  return (
  <motion.div
    className="flex-1 text-center"
    variants={itemVariants}
    {...cardHover}
  >
    <motion.div
      className="w-20 h-20 mx-auto rounded-lg bg-[color:var(--azix-green)] text-white flex items-center justify-center font-bold text-xl shadow-md"
      initial={{ rotateZ: -6, opacity: 0 }}
      whileInView={{ rotateZ: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {n}
    </motion.div>
    <h4 className="mt-4 font-semibold">{title}</h4>
    <p className="text-gray-600 mt-2">{desc}</p>
  </motion.div>
  );
};

export default function HowItWorks(){
  const { ref, controls } = useScrollAnimation();

  return (
    <section ref={ref} className="max-w-7xl mx-auto px-6 py-16">
      <motion.h2
        className="text-3xl font-extrabold text-center"
        initial="hidden"
        animate={controls}
        variants={itemVariants}
      >
        How Azix Escrow Works
      </motion.h2>
      <motion.p
        className="text-center text-gray-600 mt-4"
        initial="hidden"
        animate={controls}
        variants={itemVariants}
        transition={{ delay: 0.1 }}
      >
        Four simple steps to absolute peace of mind.
      </motion.p>

      <motion.div
        className="mt-12 flex flex-col md:flex-row gap-8"
        initial="hidden"
        animate={controls}
        variants={containerVariants}
      >
        <Step n="01" title="Enter Vendor Wallet" desc="Browse trusted businesses across construction, agriculture, tourism, retail, and real estate." />
        <Step n="02" title="Secure Payment" desc="Funds are safely locked in our cryptographic escrow smart contracts instantly." />
        <Step n="03" title="Service Delivery" desc="The verified vendor receives notification and completes work or delivers goods." />
        <Step n="04" title="Payment Released" desc="Funds are released to the vendor only after you confirm satisfaction." />
      </motion.div>
    </section>
  );
}
