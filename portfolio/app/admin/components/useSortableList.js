'use client';

import { useEffect, useRef, useState } from 'react';

// Pointer (mouse/touch) drag reordering for admin lists.
// Rows need data-sortable-key="<key>"; attach listRef to their container and
// startDrag to a handle's onPointerDown.
export default function useSortableList(onMove) {
  const listRef = useRef(null);
  const endDragRef = useRef(null);
  const onMoveRef = useRef(onMove);
  const [draggingKey, setDraggingKey] = useState('');

  useEffect(() => {
    onMoveRef.current = onMove;
  }, [onMove]);

  useEffect(() => () => endDragRef.current?.(), []);

  const startDrag = (event, key) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    event.preventDefault();
    endDragRef.current?.();

    const pointerId = event.pointerId;
    event.currentTarget.focus?.({ preventScroll: true });
    setDraggingKey(key);

    const onPointerMove = (moveEvent) => {
      if (moveEvent.pointerId !== pointerId) return;

      const container = listRef.current;
      if (!container) return;
      if (moveEvent.cancelable) moveEvent.preventDefault();

      const rowElements = Array.from(container.querySelectorAll('[data-sortable-key]'));
      if (rowElements.length === 0) return;

      const y = moveEvent.clientY;
      let targetElement = rowElements.find((element) => {
        const rect = element.getBoundingClientRect();
        return y >= rect.top && y <= rect.bottom;
      });

      if (!targetElement) {
        const firstRect = rowElements[0].getBoundingClientRect();
        const lastRect = rowElements[rowElements.length - 1].getBoundingClientRect();
        if (y < firstRect.top) targetElement = rowElements[0];
        else if (y > lastRect.bottom) targetElement = rowElements[rowElements.length - 1];
      }

      const targetKey = targetElement?.getAttribute('data-sortable-key');
      if (!targetKey || targetKey === key) return;

      onMoveRef.current?.(key, targetKey);
    };

    const stopDrag = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
      window.removeEventListener('blur', stopDrag);
      document.documentElement.classList.remove('select-none');
      setDraggingKey('');
      if (endDragRef.current === stopDrag) endDragRef.current = null;
    };

    endDragRef.current = stopDrag;
    document.documentElement.classList.add('select-none');
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    window.addEventListener('blur', stopDrag);
  };

  return { listRef, draggingKey, startDrag };
}
