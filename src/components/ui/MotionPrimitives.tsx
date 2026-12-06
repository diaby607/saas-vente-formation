import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export const EASE_PRO = [0.22, 1, 0.36, 1] as const;

export const SPRING_TAB = {
  type: 'spring',
  stiffness: 460,
  damping: 34,
  mass: 0.85,
} as const;

export const SPRING_CARD = {
  type: 'spring',
  stiffness: 340,
  damping: 26,
} as const;

export function MotionPage({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: EASE_PRO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionStaggerList({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.055,
            delayChildren: 0.03,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionCardItem({
  children,
  className = '',
  hoverLift = true,
}: {
  children: ReactNode;
  className?: string;
  hoverLift?: boolean;
}) {
  return (
    <motion.article
      layout
      variants={{
        hidden: { opacity: 0, y: 16, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.34, ease: EASE_PRO },
        },
      }}
      whileHover={hoverLift ? { y: -5, transition: SPRING_CARD } : undefined}
      whileTap={hoverLift ? { scale: 0.99 } : undefined}
      className={className}
    >
      {children}
    </motion.article>
  );
}

export function MotionModal({
  open,
  onClose,
  labelledBy,
  maxWidthClass = 'max-w-lg',
  compact = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  maxWidthClass?: string;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] ${
            compact ? 'p-2 sm:p-3' : 'p-4'
          }`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: EASE_PRO }}
            className={`w-full ${maxWidthClass} bg-white shadow-2xl overflow-y-auto ${
              compact
                ? 'rounded-2xl p-3.5 sm:p-4 max-h-[94vh]'
                : 'rounded-3xl p-5 sm:p-6 max-h-[90vh]'
            }`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function MotionSuccessBadge({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 360, damping: 20, delay: 0.08 }}
      className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto ring-8 ring-emerald-50/60"
    >
      {children}
    </motion.div>
  );
}
