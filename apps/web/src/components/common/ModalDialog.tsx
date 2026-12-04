import React, { useEffect, useRef } from 'react';

interface ModalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  labelledBy?: string;
  ariaLabel?: string;
  /** 'any' allows backdrop click + Esc; 'closerequest' allows Esc only; 'none' disables user dismiss */
  closedBy?: 'any' | 'closerequest' | 'none';
  className?: string;
  children: React.ReactNode;
}

/**
 * Accessible top-layer dialog built on native HTML `<dialog>`.
 * Provides browser-managed focus trapping, inert background, Esc handling,
 * scroll containment (`overscroll-behavior: contain`), and light-dismiss fallback.
 */
export const ModalDialog: React.FC<ModalDialogProps> = ({
  isOpen,
  onClose,
  labelledBy,
  ariaLabel,
  closedBy = 'any',
  className = '',
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      if (closedBy === 'none') {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      onClose();
    };

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (closedBy !== 'any') return;
      pressedOutsideRef.current = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (closedBy !== 'any') return;
      if (pressedOutsideRef.current && isOutside(e)) {
        pressedOutsideRef.current = false;
        onClose();
      } else {
        pressedOutsideRef.current = false;
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [closedBy, onClose]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      aria-label={!labelledBy ? ariaLabel : undefined}
      {...({ closedby: closedBy } as any)}
      className={`app-dialog w-full ${className}`}
    >
      {children}
    </dialog>
  );
};
