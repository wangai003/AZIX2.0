import React from 'react';
import { motion } from 'framer-motion';
import trackEvent from '../../utils/analytics';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useScrollAnimation, fadeInUpVariants, containerVariants, itemVariants } from '../../hooks/useScrollAnimation';
import { useCursorHover } from '../../hooks/useCursorHover';

export default function CTASection(){
  const { ref, controls } = useScrollAnimation();
  const buttonHover = useCursorHover('button');
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <section ref={ref} className="max-w-7xl mx-auto px-6 py-20 text-center">
      <motion.h2
        className="text-4xl md:text-5xl font-extrabold"
        initial="hidden"
        animate={controls}
        variants={fadeInUpVariants}
      >
        The Future of Diaspora Commerce Starts Here
      </motion.h2>
      <motion.div
        className="flex justify-center gap-8 mt-8 items-center flex-wrap"
        initial="hidden"
        animate={controls}
        variants={containerVariants}
      >
        <motion.div className="flex gap-6 flex-wrap justify-center" variants={itemVariants}>
          <div className="flex items-center gap-2 text-gray-700"><span className="text-[color:var(--azix-gold)]">✔</span> Secure payments</div>
          <div className="flex items-center gap-2 text-gray-700"><span className="text-[color:var(--azix-gold)]">✔</span> Verified vendors</div>
          <div className="flex items-center gap-2 text-gray-700"><span className="text-[color:var(--azix-gold)]">✔</span> Protected transactions</div>
        </motion.div>
      </motion.div>

      <motion.div
        className="mt-12 flex justify-center gap-6 flex-wrap"
        initial="hidden"
        animate={controls}
        variants={containerVariants}
      >
        <motion.button
          aria-label="Start secure transaction"
          onClick={() => {
            trackEvent('cta_start_transaction', { location: 'cta_section' });
            if (user) navigate('/app'); else navigate('/login');
          }}
          className="bg-[color:var(--azix-green)] text-white px-8 md:px-10 py-4 md:py-5 rounded-full text-lg font-semibold shadow-xl focus:outline-none focus:ring-2 focus:ring-[color:var(--azix-green)]"
          variants={itemVariants}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          {...buttonHover}
        >
          Start Secure Transaction
        </motion.button>
        <motion.button
          aria-label="Become verified vendor"
          onClick={() => trackEvent('cta_become_vendor', { location: 'cta_section' })}
          className="bg-white border border-gray-200 px-8 md:px-10 py-4 md:py-5 rounded-full text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-zinc-200"
          variants={itemVariants}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          {...buttonHover}
        >
          Become Verified Vendor
        </motion.button>
      </motion.div>
    </section>
  );
}
