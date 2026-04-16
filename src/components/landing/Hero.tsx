import React from 'react';
import { Lock, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import trackEvent from '../../utils/analytics';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useScrollAnimation, fadeInUpVariants, fadeInLeftVariants, fadeInRightVariants } from '../../hooks/useScrollAnimation';
import { useCursorHover } from '../../hooks/useCursorHover';
import heroImage from './images /Gemini_Generated_Image_wwexcywwexcywwex.png';

export default function Hero() {
  const { ref, controls } = useScrollAnimation();
  const buttonHover = useCursorHover('button');
  const navigate = useNavigate();
  const { user } = useAuth();
  const textHover = useCursorHover('text');

  return (
    <section
      ref={ref}
      className="max-w-7xl mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-2 gap-10 items-center"
    >
      {/* LEFT SIDE */}
      <motion.div
        className="lg:pr-8"
        initial="hidden"
        animate={controls}
        variants={fadeInLeftVariants}
        transition={{ duration: 0.6 }}
      >
        <motion.h1
          className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight"
          variants={fadeInUpVariants}
          initial="hidden"
          animate={controls}
          transition={{ duration: 0.6, delay: 0.1 }}
          {...textHover}
        >
          Secure payments for diaspora commerce
          <br />
          Move money confidently
          <br />
          <span className="text-[color:var(--azix-gold)]">
            — escrow, verification, low fees
          </span>
        </motion.h1>

        <motion.p
          className="mt-6 text-lg text-gray-600 max-w-xl"
          variants={fadeInUpVariants}
          initial="hidden"
          animate={controls}
          transition={{ duration: 0.6, delay: 0.2 }}
          {...textHover}
        >
          Azix protects cross-border transactions with escrow, verified vendors,
          and transparent fees — so families and businesses stay secure and in control.
        </motion.p>

        <motion.div
          className="mt-8 flex flex-wrap gap-4 items-center"
          variants={fadeInUpVariants}
          initial="hidden"
          animate={controls}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <motion.button
            onClick={() => {
              trackEvent('landing_cta_primary', { label: 'Start Secure Transaction' });
              if (user) navigate('/app');
              else navigate('/login');
            }}
            className="bg-[color:var(--azix-green)] text-white px-6 py-3 rounded-full shadow-md hover:bg-[color:var(--azix-green-dark)] focus:outline-none focus:ring-2 focus:ring-[color:var(--azix-green)]"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            {...buttonHover}
          >
            Start Secure Transaction
          </motion.button>

          <motion.button
            onClick={() => {
              trackEvent('landing_cta_secondary', { label: 'Explore Verified Vendors' });
              window.location.href = '/apps/community';
            }}
            className="border border-[color:var(--azix-green)] text-[color:var(--azix-green)] px-6 py-3 rounded-full focus:outline-none focus:ring-2 focus:ring-[color:var(--azix-green)]"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            {...buttonHover}
          >
            Explore Verified Vendors
          </motion.button>

          <motion.div
            className="w-full mt-3 text-sm text-gray-500"
            variants={fadeInUpVariants}
            initial="hidden"
            animate={controls}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <span className="font-medium">Privacy:</span> We never share your funds — escrow holds protect payments until delivery.
          </motion.div>
        </motion.div>
      </motion.div>

      {/* RIGHT SIDE (FIXED IMAGE SECTION) */}
      <motion.div
        className="relative w-full"
        variants={fadeInRightVariants}
        initial="hidden"
        animate={controls}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <div className="bg-gradient-to-br from-[color:var(--azix-green)]/10 to-[color:var(--azix-gold)]/10 rounded-xl shadow-lg overflow-hidden">
          {/* Hero Image */}
          <img
            src={heroImage}
            alt="Illustration showing secure cross-border commerce"
            className="w-full h-[400px] object-cover"
          />
        </div>

        {/* LEFT BADGE */}
        <div className="absolute bottom-6 left-6 bg-white px-4 py-2 rounded-full flex items-center gap-3 shadow-md">
          <img
            src="https://files.catbox.moe/anonp3.png"
            alt="AZIX"
            className="w-8 h-8 object-contain"
          />
          <div className="text-sm text-gray-600">
            <MapPin size={14} className="inline mr-2 text-gray-500" />
            Dallas, USA
          </div>
        </div>

        {/* RIGHT BADGE */}
        <div className="absolute bottom-6 right-6 bg-white px-4 py-2 rounded-full flex items-center gap-3 shadow-md">
          <div className="text-sm text-gray-600">
            <MapPin size={14} className="inline mr-2 text-gray-500" />
            Nairobi, KE
          </div>
        </div>
      </motion.div>
    </section>
  );
}