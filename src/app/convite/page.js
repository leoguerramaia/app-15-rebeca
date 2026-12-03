"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function ConvitePage() {
  const [confirmationLink, setConfirmationLink] = useState('');
  const [videoFinished, setVideoFinished] = useState(false);

  const handleVideoEnded = () => {
    setVideoFinished(true);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    let isActive = true;

    const loadConfirmationLink = async () => {
      const params = new URLSearchParams(window.location.search);
      const rawLink = params.get('confirmacao');

      if (rawLink) {
        try {
          const destination = new URL(rawLink, window.location.origin);
          if (destination.origin === window.location.origin && destination.pathname.startsWith('/rsvp/')) {
            setConfirmationLink(destination.href);
            return;
          }
        } catch {
          // Continue to the short guest identifier when an older link is invalid.
        }
      }

      const invitedGuestId = params.get('id');
      if (!invitedGuestId) return;

      const { data: invitedGuest, error } = await supabase
        .from('guests')
        .select('id, name')
        .eq('id', invitedGuestId)
        .maybeSingle();

      if (isActive && !error && invitedGuest) {
        const slug = invitedGuest.name.toLowerCase()
          .normalize('NFD')
          .replace(/[\\u0300-\\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '');
        setConfirmationLink(window.location.origin + '/rsvp/' + slug + '-' + invitedGuest.id);
      }
    };

    loadConfirmationLink();
    return () => {
      isActive = false;
    };
  }, []);

  return (
    <main className="min-h-[100svh] bg-[#0B1D3A] px-4 py-4 text-[#F4EFE6] sm:px-8 sm:py-6">
      <section className="mx-auto flex min-h-[calc(100svh-2rem)] w-full max-w-4xl flex-col items-center justify-center gap-4">
        <div className="text-center">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C2A24A] sm:text-xs">
            Aniversário De 15 Anos
          </p>
          <h1 className="font-serif text-2xl sm:text-4xl">Convite Da Rebeca</h1>
          <p className="mt-2 text-xs text-[#F4EFE6]/75 sm:text-sm">
            Assista Ao Vídeo E Confirme Sua Presença
          </p>
        </div>

        <div className="h-[78svh] max-h-[720px] max-w-full aspect-[9/16] shrink-0 overflow-hidden rounded-3xl border border-[#C2A24A]/45 bg-[#2A4B7C]/35 shadow-2xl shadow-black/30">
          <video
            className="h-full w-full bg-black object-contain"
            controls
            playsInline
            preload="metadata"
            onEnded={handleVideoEnded}
            aria-label="Vídeo-convite Do Aniversário Da Rebeca"
          >
            <source src="/Convite%2015%20Anos%20Rebeca.mp4" type="video/mp4" />
            Seu Navegador Não Consegue Reproduzir Este Vídeo.
          </video>
        </div>

        <div aria-live="polite" className="min-h-16 text-center">
          {videoFinished && confirmationLink ? (
            <a
              href={confirmationLink}
              className="inline-flex min-h-14 items-center justify-center rounded-full bg-[#6B1D2B] px-8 text-base font-semibold text-white shadow-lg shadow-black/20 transition hover:bg-[#7D2635] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C2A24A]"
            >
              Confirmar Presença
            </a>
          ) : videoFinished ? (
            <p className="text-sm text-[#F4EFE6]/80">
              Peça À Pessoa Que Enviou O Convite O Link De Confirmação.
            </p>
          ) : (
            <p className="text-sm text-[#F4EFE6]/65">
              O Botão De Confirmação Aparecerá Ao Final Do Vídeo.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
