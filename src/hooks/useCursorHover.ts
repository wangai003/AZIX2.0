import { useCursor } from '../context/CursorContext';

export function useCursorHover(type: 'button' | 'link' | 'text' | 'hover' = 'hover') {
  const { setCursorType, resetCursor } = useCursor();

  return {
    onMouseEnter: () => setCursorType(type),
    onMouseLeave: () => resetCursor(),
  };
}

export default useCursorHover;
