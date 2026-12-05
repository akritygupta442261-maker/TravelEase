import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-5 right-5 z-[90] flex w-full max-w-sm flex-col gap-3 px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] || Info;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-gold-400/30 bg-ocean-950/95 p-4 text-ivory-100 shadow-glass backdrop-blur-xl"
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ivory-50">{toast.title}</p>
                {toast.description && <p className="mt-0.5 text-xs leading-relaxed text-ivory-200/75">{toast.description}</p>}
              </div>
              <button type="button" onClick={() => removeToast(toast.id)} aria-label="Dismiss notification" className="rounded-full p-1 text-ivory-200/60 hover:bg-white/10 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
