import { MessageCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAppStore } from '../../store/useAppStore';

export function WhatsAppFloat() {
  const { pathname } = useLocation();
  const whatsappNumber = useAppStore((s) => s.settings.whatsappNumber);

  if (pathname.startsWith('/admin') || pathname.startsWith('/connexion')) {
    return null;
  }

  const cleanNumber = whatsappNumber.replace(/[^0-9]/g, '');
  const href = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
    'Bonjour, je souhaite avoir des informations et m’inscrire à une formation.'
  )}`;

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter l’équipe sur WhatsApp"
      initial={{ opacity: 0, scale: 0.85, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24, delay: 0.15 }}
      whileHover={{ scale: 1.05, y: -2 }}
      whileTap={{ scale: 0.96 }}
      className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-30 inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 h-10 sm:h-11 shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
    >
      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">WhatsApp</span>
    </motion.a>
  );
}
