"use client";

import { useEffect, useState } from 'react';

export default function ConvitePage() {
  const [confirmationLink, setConfirmationLink] = useState('');
  const [videoFinished, setVideoFinished] = useState(false);

  useEffect(() => {
    const rawLink = new URLSearchParams(window.location.search).get('confirmacao');
    if (!rawLink) return;

    try {
      const destination = new URL(rawLink, window.location.origin);
      if (destination.origin === window.location.origin && destination.pathname.startsWith('/rsvp/')) {
        setConfirmationLink(destination.href);
      }
    } catch {
      setConfirmationLink('');
    }
  }, []);

  return (
    <main className="min-h-screen bg-[#0B1D3A] px-5 py-10 text-[#F4EFE6] sm:px-8">
      <section className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-4xl flex-col items-center justify-center gap-7">
        <div className="text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#C2A24A]">
            Aniversário De 15 Anos
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl">Convite Da Rebeca</h1>
          <p className="mt-3 text-sm text-[#F4EFE6]/75">
            Assista Ao Vídeo E Confirme Sua Presença
          </p>
        </div>

        <div className="w-full overflow-hidden rounded-3xl border border-[#C2A24A]/45 bg-[#2A4B7C]/35 shadow-2xl shadow-black/30">
          <video
            className="aspect-video w-full bg-black"
            controls
            playsInline
            preload="metadata"
            onEnded={() => setVideoFinished(true)}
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
