import { useLayoutEffect } from 'react';

/** Gives the focus back to the element that opened a modal once it closes. */
export const useRestoreFocus = (isOpen: boolean) => {
  useLayoutEffect(() => {
    if (!isOpen) return;
    const trigger = document.activeElement;
    return () => {
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, [isOpen]);
};
