'use client';

import { useEffect, useState } from 'react';
import { waLinkFor } from '@/lib/contact';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

/**
 * Tombol WhatsApp melayang (docs/14 §2 "elemen melayang"). Muncul setelah
 * pengguna menggulir satu layar supaya tidak menutupi hero di HP.
 */
export function WhatsAppFab() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <a
      href={waLinkFor('Halo, saya ingin bertanya tentang undangan digital.')}
      target="_blank"
      rel="noreferrer"
      data-testid="whatsapp-fab"
      className="fixed right-3 bottom-3 z-40 flex items-center gap-2 rounded-full bg-emerald-700 px-3.5 py-2.5 text-[0.72rem] font-semibold text-white shadow-[0_16px_32px_-18px_rgba(4,120,87,0.8)]"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2Zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20Zm4.5-5.7c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.1-.2 0-.4.1-.5l.4-.5c.1-.2.1-.3 0-.5l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.4a2.9 2.9 0 0 0-.9 2.1c0 1.2.9 2.5 1 2.7s1.6 2.5 3.9 3.4c1.9.8 2.3.7 2.7.6.5 0 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1Z" />
      </svg>
      {t('catalog.whatsappCta')}
    </a>
  );
}
