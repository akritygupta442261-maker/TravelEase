import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-2xl',
  disableClose = false,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !disableClose) onClose();
    };
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = orig;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, disableClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => { if (!disableClose) onClose(); }}
            className="fixed inset-0 bg-ocean-950/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 max-h-[88vh] w-full ${maxWidth} overflow-y-auto rounded-3xl border border-gold-400/25 bg-ivory-100 p-6 text-ink-900 shadow-editorial sm:p-8`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-ink-900/10 pb-4">
              <div>
                {subtitle && <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">{subtitle}</p>}
                <h3 className="mt-1 font-editorial text-2xl font-semibold text-ocean-950 sm:text-3xl">{title}</h3>
              </div>
              <button
                type="button"
                disabled={disableClose}
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-full border border-ink-900/10 p-2 text-ink-700 transition hover:bg-ocean-900 hover:text-ivory-100 disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
