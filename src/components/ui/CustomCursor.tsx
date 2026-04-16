import React from 'react';
import { motion } from 'framer-motion';
import { useCursor, type CursorType } from '../../context/CursorContext';

const cursorStyles: Record<CursorType, { size: number; color: string; opacity: number }> = {
  default: { size: 12, color: 'rgba(34, 197, 94, 0.5)', opacity: 0.5 },
  button: { size: 32, color: 'rgba(34, 197, 94, 0.8)', opacity: 0.8 },
  link: { size: 18, color: 'rgba(59, 130, 246, 0.6)', opacity: 0.6 },
  text: { size: 10, color: 'rgba(100, 116, 139, 0.4)', opacity: 0.4 },
  hover: { size: 28, color: 'rgba(34, 197, 94, 0.9)', opacity: 0.9 },
};

export default function CustomCursor() {
  const context = useCursor() as any;
  const { cursorState } = context;
  const style = cursorStyles[cursorState.type as CursorType];

  return (
    <>
      {/* Hide default cursor */}
      <style>{`
        body, body * { cursor: none !important; }
        input, textarea, a { cursor: text !important; }
      `}</style>

      {/* Main cursor circle */}
      <motion.div
        className="pointer-events-none fixed top-0 left-0 z-[9999] mix-blend-screen"
        animate={{
          x: cursorState.x - style.size / 2,
          y: cursorState.y - style.size / 2,
        }}
        transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      >
        <motion.div
          className="rounded-full border-2"
          animate={{
            width: style.size,
            height: style.size,
            borderColor: style.color,
            boxShadow: `0 0 ${style.size * 0.75}px ${style.color}`,
          }}
          transition={{ duration: 0.3 }}
        />
      </motion.div>

      {/* Trailing dot */}
      <motion.div
        className="pointer-events-none fixed top-0 left-0 z-[9998] rounded-full"
        animate={{
          x: cursorState.x - 4,
          y: cursorState.y - 4,
        }}
        transition={{ type: 'spring', stiffness: 200, damping: 30 }}
        style={{
          width: 8,
          height: 8,
          backgroundColor: style.color,
          opacity: style.opacity * 0.6,
        }}
      />
    </>
  );
}
