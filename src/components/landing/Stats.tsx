import React from 'react';
import { motion } from 'framer-motion';
import { useScrollAnimation, containerVariants, itemVariants } from '../../hooks/useScrollAnimation';
import { useCursorHover } from '../../hooks/useCursorHover';

const Stat = ({value, label}:{value:string, label:string}) => {
  const cardHover = useCursorHover('hover');
  return (
  <motion.div
    className="bg-white rounded-xl shadow-sm p-8 text-center"
    variants={itemVariants}
    {...cardHover}
  >
    <motion.div
      className="text-3xl font-extrabold text-[color:var(--azix-green)]"
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {value}
    </motion.div>
    <div className="text-sm text-gray-600 mt-2">{label}</div>
  </motion.div>
  );
};

export default function Stats(){
  const { ref, controls } = useScrollAnimation();

  return (
    <section ref={ref} className="max-w-7xl mx-auto px-6 py-16">
      <motion.h2
        className="text-3xl font-extrabold text-center"
        initial="hidden"
        animate={controls}
        variants={itemVariants}
      >
        Trusted by a Growing Global Community
      </motion.h2>
      <motion.p
        className="text-center text-gray-600 max-w-2xl mx-auto mt-4"
        initial="hidden"
        animate={controls}
        variants={itemVariants}
        transition={{ delay: 0.1 }}
      >
        
      </motion.p>

      <motion.div
        className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-10"
        initial="hidden"
        animate={controls}
        variants={containerVariants}
      >
        <Stat value="8,500+" label="REGISTERED USERS" />
        <Stat value="420+" label="VERIFIED VENDORS" />
        <Stat value="$3.2M+" label="ESCROW TRANSACTIONS" />
        <Stat value="12" label="COUNTRIES CONNECTED" />
      </motion.div>
    </section>
  );
}
