"use client";

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { CheckCircle2, AlertTriangle, XCircle, ShieldCheck, Flower2, RotateCcw, LogOut } from 'lucide-react';

export default function PortariaPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [guestInfo, setGuestInfo] = useState(null);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const scannerRef = useRef(null);

  useEffect(() => {
    const session = localStorage.getItem('currentUser');
    if (!session) {
      router.push('/');
      return;
    }
    const cachedUser = JSON.parse(session);
    const parsed = { id: cachedUser.id, name: cachedUser.name, username: cachedUser.username, role: cachedUser.role };
    localStorage.setItem('currentUser', JSON.stringify(parsed));
    if (parsed.role !== 'portaria' && parsed.role !== 'admin') {
      router.push('/');
      return;
    }
    setCurrentUser(parsed);

    const scanner = new Html5QrcodeScanner(
      "reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );

    scanner.render(onScanSuccess, onScanError);
    scannerRef.current = scanner;

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(error => console.error(error));
      }
    };
  }, []);

  const handleLogout = async () => {
    await fetch('/api/security/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) });
    localStorage.removeItem('currentUser');
    router.push('/');
  };

  const onScanSuccess = async (decodedText) => {
    setScanResult(decodedText);
    await validateQrCode(decodedText);
  };

  const onScanError = () => {};

  const adminRequest = async (action, payload = {}) => {
    const response = await fetch('/api/security/admin', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Operação não concluída.');
    return result;
  };

  const validateQrCode = async (qrData) => {
    setLoading(true);
    setStatusMessage({ type: '', text: '' });
    setGuestInfo(null);

    try {
      const lookup = await adminRequest('gate.lookup', { qr: qrData });
      const data = lookup.data;
      if (!data) {
        setStatusMessage({ type: 'error', text: 'QR Code inválido ou convidado não encontrado!' });
        return;
      }

      setGuestInfo(data);
      const isConfirmed = data.attendance_status === 'confirmado' || (data.confirmed && !data.attendance_status);
      if (!isConfirmed) {
        setStatusMessage({ type: 'warning', text: `Atenção: O convite de ${data.name} consta como PENDENTE ou RECUSADO!` });
        return;
      }
      if (data.checked_in) {
        setStatusMessage({ type: 'warning', text: 'Este QR Code já foi utilizado anteriormente.' });
        return;
      }

      const checkin = await adminRequest('gate.checkin', { id: data.id });
      if (checkin.result === 'already-used') {
        setStatusMessage({ type: 'warning', text: 'Este QR Code acabou de ser utilizado.' });
      } else if (checkin.result === 'not-confirmed') {
        setStatusMessage({ type: 'warning', text: 'O convite ainda não foi confirmado.' });
      } else {
        setStatusMessage({ type: 'success', text: `Entrada autorizada: Seja bem-vindo(a), ${data.name}!` });
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Erro interno ao validar o QR Code.' });
    } finally {
      setLoading(false);
    }
  };

  const resetScanner = () => {
    setScanResult(null);
    setGuestInfo(null);
    setStatusMessage({ type: '', text: '' });
  };

  return (
    <div className="min-h-screen bg-[#F4EFE6] text-slate-800 p-3 sm:p-6 font-sans flex flex-col items-center">
      <div className="max-w-xl w-full space-y-6">
        
        {/* CABEÇALHO COM LOGOFF E SESSÃO */}
        <div className="bg-white p-4 rounded-2xl border border-amber-200 flex justify-between items-center">
          <div>
            <h2 className="text-sm font-bold text-slate-200">Portaria Do Evento</h2>
            {currentUser && <p className="text-xs text-slate-400">Operador: <strong className="text-white">{currentUser.name}</strong></p>}
          </div>
          <button onClick={handleLogout} className="bg-red-500/20 hover:bg-red-500/30 text-red-300 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all">
            <LogOut size={14} /> Logoff
          </button>
        </div>

        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/20 text-amber-700 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck size={16} /><span className="fairytale-mark"><Flower2 size={14} /></span> Controlo de Portaria
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold">Aniversário 15 Anos Rebeca Guerra</h1>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-xl overflow-hidden">
          <div id="reader" className="w-full rounded-xl overflow-hidden"></div>
        </div>

        {loading && (
          <div className="bg-white p-6 rounded-2xl border border-amber-200 text-center animate-pulse">
            <p className="text-amber-700 font-medium">A Validar QR Code...</p>
          </div>
        )}

        {statusMessage.text && (
          <div className={`p-6 rounded-2xl border space-y-4 shadow-lg ${
            statusMessage.type === 'success' ? 'bg-green-950/50 border-green-500/50 text-green-200' :
            statusMessage.type === 'warning' ? 'bg-amber-950/50 border-amber-500/50 text-amber-200' :
            'bg-red-950/50 border-red-500/50 text-red-200'
          }`}>
            <div className="flex items-start gap-3">
              {statusMessage.type === 'success' && <CheckCircle2 size={28} className="text-green-400 flex-shrink-0 mt-0.5" />}
              {statusMessage.type === 'warning' && <AlertTriangle size={28} className="text-amber-400 flex-shrink-0 mt-0.5" />}
              {statusMessage.type === 'error' && <XCircle size={28} className="text-red-400 flex-shrink-0 mt-0.5" />}
              
              <div className="space-y-1">
                <p className="font-bold text-base">{statusMessage.text}</p>
                {guestInfo && (
                  <div className="text-xs space-y-0.5 opacity-90 pt-2 border-t border-white/10">
                    <p><strong>Convidado:</strong> {guestInfo.name}</p>
                    <p><strong>Categoria:</strong> {guestInfo.category === 'crianca' ? 'Criança (<10 anos)' : 'Adulto'}</p>
                    <p><strong>Telefone:</strong> {guestInfo.phone}</p>
                  </div>
                )}
              </div>
            </div>

            <button onClick={resetScanner} className="w-full bg-emerald-800 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 text-xs">
              <RotateCcw size={14} /> Ler Próximo QR Code
            </button>
          </div>
        )}

      </div>
    </div>
  );
}