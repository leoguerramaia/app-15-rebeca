"use client";

import { useEffect, useState, Suspense, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { CheckCircle2, XCircle, Calendar, MapPin, Flower2, Sparkles } from 'lucide-react';

function RsvpContent() {
  const params = useParams();
  const slugParam = params?.id || ''; 
  
  const [guest, setGuest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [responded, setResponded] = useState(false);
  const [downloadingInvitation, setDownloadingInvitation] = useState(false);
  const qrCodeRef = useRef(null);

  useEffect(() => {
    if (slugParam) {
      fetchGuestDetails();
    }
  }, [slugParam]);

  const fetchGuestDetails = async () => {
    try {
      // Extrai o ID do final do slug (último segmento após o último hífen)
      const parts = slugParam.split('-');
      const rawId = parts[parts.length - 1];

      console.log("Slug recebido:", slugParam, "| ID extraído:", rawId);

      // 1. Tenta buscar diretamente pelo ID extraído (compatível com UUID ou string)
      let { data, error } = await supabase
        .from('guests')
        .select('*')
        .eq('id', rawId)
        .maybeSingle();

      // 2. Se falhar ou não encontrar e o ID for numérico, tenta como inteiro
      if ((error || !data) && !isNaN(rawId)) {
        const numericId = parseInt(rawId, 10);
        const resNumeric = await supabase
          .from('guests')
          .select('*')
          .eq('id', numericId)
          .maybeSingle();
        data = resNumeric.data;
        error = resNumeric.error;
      }

      // 3. Fallback de segurança: se ainda não encontrou, tenta buscar por correspondência parcial no ID ou nome
      if (!data) {
        const { data: allGuests } = await supabase.from('guests').select('*');
        if (allGuests) {
          const found = allGuests.find(g => String(g.id) === String(rawId) || slugParam.includes(g.id));
          if (found) data = found;
        }
      }

      if (!data) {
        console.error('Convidado não encontrado para o ID:', rawId);
      } else {
        setGuest(data);
        if (data.attendance_status && data.attendance_status !== 'pendente') {
          setResponded(true);
        }
      }
    } catch (err) {
      console.error('Erro crítico ao buscar convidado:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadInvitation = async () => {
    const svg = qrCodeRef.current?.querySelector('svg');
    if (!guest || !svg) return;

    setDownloadingInvitation(true);
    let qrSvgUrl;
    let invitationUrl;
    try {
      const loadImage = (src) => new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Não foi possível carregar a imagem do convite.'));
        image.src = src;
      });

      const svgBlob = new Blob(
        [new XMLSerializer().serializeToString(svg)],
        { type: 'image/svg+xml;charset=utf-8' }
      );
      qrSvgUrl = URL.createObjectURL(svgBlob);

      const [art, qrImage] = await Promise.all([
        loadImage('/images/Convite%20Rebeca%209x16.jpeg'),
        loadImage(qrSvgUrl)
      ]);
      const canvas = document.createElement('canvas');
      canvas.width = art.naturalWidth;
      canvas.height = art.naturalHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Não foi possível preparar o convite.');

      context.drawImage(art, 0, 0, canvas.width, canvas.height);

      const padding = Math.round(canvas.width * 0.025);
      const qrSize = Math.round(canvas.width * 0.2);
      const labelHeight = Math.round(canvas.width * 0.055);
      const cardWidth = qrSize + padding * 2;
      const cardHeight = qrSize + padding * 2 + labelHeight;
      const cardX = (canvas.width - cardWidth) / 2;
      const cardY = canvas.height - cardHeight - Math.round(canvas.height * 0.025);

      context.save();
      context.shadowColor = 'rgba(11, 29, 58, 0.22)';
      context.shadowBlur = Math.round(canvas.width * 0.012);
      context.shadowOffsetY = Math.round(canvas.width * 0.006);
      context.fillStyle = '#FFFFFF';
      context.beginPath();
      if (context.roundRect) {
        context.roundRect(cardX, cardY, cardWidth, cardHeight, Math.round(canvas.width * 0.018));
      } else {
        context.rect(cardX, cardY, cardWidth, cardHeight);
      }
      context.fill();
      context.restore();

      context.strokeStyle = '#C2A24A';
      context.lineWidth = Math.max(2, Math.round(canvas.width * 0.003));
      context.stroke();

      context.fillStyle = '#0B1D3A';
      let nameFontSize = Math.round(canvas.width * 0.019);
      const nameLabel = guest.name.trim();
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = `600 ${nameFontSize}px Arial, sans-serif`;
      while (context.measureText(nameLabel).width > cardWidth - padding && nameFontSize > 12) {
        nameFontSize -= 1;
        context.font = `600 ${nameFontSize}px Arial, sans-serif`;
      }
      context.fillText(nameLabel, canvas.width / 2, cardY + labelHeight / 2, cardWidth - padding);

      context.imageSmoothingEnabled = false;
      context.drawImage(qrImage, cardX + padding, cardY + labelHeight, qrSize, qrSize);

      const imageBlob = await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Não foi possível gerar o arquivo para download.'));
        }, 'image/png');
      });
      invitationUrl = URL.createObjectURL(imageBlob);
      const link = document.createElement('a');
      const guestSlug = guest.name.toLowerCase().normalize('NFD')
        .replace(/[\\u0300-\\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      link.href = invitationUrl;
      link.download = `convite-rebeca-${guestSlug}-qr.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Erro ao gerar convite com QR Code:', error);
      alert('Não foi possível gerar o convite. Tente novamente.');
    } finally {
      if (qrSvgUrl) URL.revokeObjectURL(qrSvgUrl);
      if (invitationUrl) URL.revokeObjectURL(invitationUrl);
      setDownloadingInvitation(false);
    }
  };

  const handleResponse = async (status) => {
    if (!guest) return;

    const { error } = await supabase
      .from('guests')
      .update({ 
        attendance_status: status,
        confirmed: status === 'confirmado' 
      })
      .eq('id', guest.id);

    if (!error) {
      setGuest({ ...guest, attendance_status: status, confirmed: status === 'confirmado' });
      setResponded(true);
    } else {
      alert('Erro ao registar resposta. Tente novamente.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F4EFE6] via-[#F4EFE6] to-emerald-50 flex items-center justify-center p-3 sm:p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-600 font-medium">A Carregar O Seu Convite Especial...</p>
        </div>
      </div>
    );
  }

  if (!guest) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F4EFE6] via-[#F4EFE6] to-emerald-50 flex items-center justify-center p-3 sm:p-6">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center max-w-md w-full space-y-3">
          <h1 className="text-2xl font-bold text-slate-800">Convite Não Encontrado</h1>
          <p className="text-slate-600">Verifique o link recebido ou entre em contacto com os organizadores.</p>
        </div>
      </div>
    );
  }

  const isConfirmed = guest.attendance_status === 'confirmado' || (guest.confirmed && !guest.attendance_status);
  const isRefused = guest.attendance_status === 'recusado';

  const qrCodeValue = guest.qr_code || `EVENTO: Aniversário 15 Anos Rebeca Guerra | CONVIDADO: ${guest.name} | STATUS: Pessoal e Intransferível`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4EFE6] via-[#F4EFE6] to-emerald-50 flex items-center justify-center p-3 sm:p-6 font-sans">
      <div className="bg-white max-w-lg w-full p-8 rounded-3xl shadow-xl border border-amber-100 text-center space-y-6 relative overflow-hidden">
        
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-400 via-amber-400 to-amber-500"></div>

        <div className="space-y-2 pt-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold tracking-wider uppercase">
            <Sparkles size={14} /><span className="fairytale-mark"><Flower2 size={14} /></span> Convite Especial
          </span>
          <h1 className="text-4xl sm:text-5xl font-semibold text-slate-800 tracking-tight">Aniversário 15 Anos Rebeca Guerra</h1>
          <p className="text-slate-600 text-sm">Olá, <strong className="text-amber-600">{guest.name}</strong>! É uma alegria imensa contar com a sua presença.</p>
        </div>

        <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100 flex flex-col gap-2 text-left text-sm text-slate-700">
          <div className="flex items-center gap-3">
            <Calendar className="text-amber-600 flex-shrink-0" size={18} />
            <span>Confirme Sua Presença Com Antecedência.</span>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="text-amber-600 flex-shrink-0" size={18} />
            <span>Local Exclusivo Em Teresina - PI</span>
          </div>
        </div>

        {!responded || (!isConfirmed && !isRefused) ? (
          <div className="space-y-4 pt-2">
            <p className="text-sm font-semibold text-slate-700">Você Poderá Comparecer Ao Evento?</p>
            <div className="flex gap-4">
              <button
                onClick={() => handleResponse('confirmado')}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-md shadow-green-600/20 flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={20} />
                Sim, poderei ir!
              </button>
              <button
                onClick={() => handleResponse('recusado')}
                className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold py-3.5 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <XCircle size={20} />
                Não poderei ir
              </button>
            </div>
          </div>
        ) : isConfirmed ? (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-6 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-center gap-2 text-green-700 font-bold text-lg">
              <CheckCircle2 size={24} />
              Presença Confirmada!
            </div>
            <p className="text-xs text-slate-600">
              Obrigado por confirmar! Apresente o seu QR Code pessoal e intransferível na portaria do evento.
            </p>
            
            <div className="bg-white p-4 rounded-xl border border-green-200 shadow-sm max-w-[220px] mx-auto space-y-2">
              <div ref={qrCodeRef} className="mx-auto w-full" aria-label="QR Code De Acesso Pessoal">
                <QRCodeSVG value={qrCodeValue} size={200} level="H" bgColor="#FFFFFF" fgColor="#0B1D3A" className="h-auto w-full" />
              </div>
              <div className="text-[11px] text-slate-500 font-semibold leading-tight">
                <p className="text-slate-800 font-bold">{guest.name}</p>
                <p className="text-amber-600 mt-0.5">Pessoal E Intransferível</p>
              </div>
            </div>

            <button
              onClick={handleDownloadInvitation}
              disabled={downloadingInvitation}
              className="w-full inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#6B1D2B] px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#7D2635] disabled:cursor-wait disabled:opacity-70"
            >
              <span>{downloadingInvitation ? 'Preparando O Convite...' : 'Baixar Convite Com QR Code'}</span>
            </button>
            <button
              onClick={() => setResponded(false)}
              className="text-xs text-slate-500 underline hover:text-slate-700 font-medium"
            >
              Alterar minha resposta
            </button>
          </div>
        ) : (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 space-y-3 animate-fadeIn">
            <div className="flex items-center justify-center gap-2 text-red-700 font-bold text-lg">
              <XCircle size={24} />
              Resposta Registrada
            </div>
            <p className="text-xs text-slate-600">
              Lamentamos que não possa comparecer, mas agradecemos por nos avisar!
            </p>
            <button
              onClick={() => setResponded(false)}
              className="text-xs text-slate-500 underline hover:text-slate-700 font-medium"
            >
              Alterar minha resposta
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default function RsvpPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-[#F4EFE6] via-[#F4EFE6] to-emerald-50 flex items-center justify-center p-3 sm:p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-600 font-medium">A Carregar...</p>
        </div>
      </div>
    }>
      <RsvpContent />
    </Suspense>
  );
}