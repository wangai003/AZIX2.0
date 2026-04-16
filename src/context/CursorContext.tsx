import React, { createContext, useState, useCallback } from 'react';

export type CursorType = 'default' | 'button' | 'link' | 'text' | 'hover';

interface CursorState {
  x: number;
  y: number;
  type: CursorType;
  isActive: boolean;
}

interface CursorContextType {
  cursorState: CursorState;
  setCursorType: (type: CursorType) => void;
  resetCursor: () => void;
}

export const CursorContext = createContext<CursorContextType | null>(null);

export function CursorProvider({ children }: { children: React.ReactNode }) {
  const [cursorState, setCursorState] = useState<CursorState>({
    x: 0,
    y: 0,
    type: 'default',
    isActive: false,
  });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    setCursorState((prev: CursorState) => ({
      ...prev,
      x: e.clientX,
      y: e.clientY,
    }));
  }, []);

  const handleMouseEnter = useCallback(() => {
    setCursorState((prev: CursorState) => ({ ...prev, isActive: true }));
  }, []);

  const handleMouseLeave = useCallback(() => {
    setCursorState((prev: CursorState) => ({ ...prev, isActive: false, type: 'default' }));
  }, []);

  React.useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseenter', handleMouseEnter);
    window.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseenter', handleMouseEnter);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [handleMouseMove, handleMouseEnter, handleMouseLeave]);

  const setCursorType = useCallback((type: CursorType) => {
    setCursorState((prev: CursorState) => ({ ...prev, type }));
  }, []);

  const resetCursor = useCallback(() => {
    setCursorState((prev: CursorState) => ({ ...prev, type: 'default' }));
  }, []);

  return (
    <CursorContext.Provider value={{ cursorState, setCursorType, resetCursor }}>
      {children}
    </CursorContext.Provider>
  );
}

export function useCursor() {
  const context = React.useContext(CursorContext);
  if (!context) {
    throw new Error('useCursor must be used within CursorProvider');
  }
  return context;
}
