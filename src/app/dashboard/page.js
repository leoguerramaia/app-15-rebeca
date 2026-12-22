"use client";

import { useEffect, useState, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import * as XLSX from 'xlsx';
import { Trash2, CheckCircle, Clock, Send, Users, User, UserPlus, ChevronDown, ChevronUp, XCircle, Edit3, QrCode, LogOut, Shield, Filter, Printer, Sparkles, Flower2, Check, AlertTriangle, UserCheck, UserX, Award, Bookmark, FileSpreadsheet, Eye, LayoutGrid } from 'lucide-react';

export default function Dashboard() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [guests, setGuests] = useState([]);
  const [tab, setTab] = useState('individual');
  
  // Filtros múltiplos
  const [activeFilters, setActiveFilters] = useState([]);
  
  // Modals de Relatório (Excel & Pré-visualização para Impressão)
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isInviteMapOpen, setIsInviteMapOpen] = useState(false);
  const [selectedInviteMapStatus, setSelectedInviteMapStatus] = useState(null);
  const [printPreviewData, setPrintPreviewData] = useState(null);
  const [printPreviewTitle, setPrintPreviewTitle] = useState('');

  // Estados Individual
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('adulto');
  const [categoriaConvite, setCategoriaConvite] = useState('REGULARES');
  const [observacao, setObservacao] = useState('Amiga Rebeca');

  // Estados Família
  const [familyName, setFamilyName] = useState('');
  const [familyPhone, setFamilyPhone] = useState('');
  const [familySizeInput, setFamilySizeInput] = useState('');
  const [familyMembers, setFamilyMembers] = useState([]);
  const [familyCategoriaConvite, setFamilyCategoriaConvite] = useState('REGULARES');
  const [familyObservacao, setFamilyObservacao] = useState('Amiga Rebeca');
  const [addingFamilyMember, setAddingFamilyMember] = useState(null);
  const [newFamilyMemberName, setNewFamilyMemberName] = useState('');
  const [newFamilyMemberCategory, setNewFamilyMemberCategory] = useState('adulto');

  // Estados de Edição Individual / Membro
  const [editingGuest, setEditingGuest] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCategory, setEditCategory] = useState('adulto');
  const [editCategoriaConvite, setEditCategoriaConvite] = useState('REGULARES');
  const [editObservacao, setEditObservacao] = useState('Amiga Rebeca');

  // Estados de Edição de Grupo Familiar Inteiro
  const [editingFamilyGroup, setEditingFamilyGroup] = useState(null);
  const [editFamilyGroupName, setEditFamilyGroupName] = useState('');
  const [editFamilyGroupPhone, setEditFamilyGroupPhone] = useState('');
  const [editFamilyGroupCategoria, setEditFamilyGroupCategoria] = useState('REGULARES');
  const [editFamilyGroupObs, setEditFamilyGroupObs] = useState('Amiga Rebeca');

  const [expandedFamilies, setExpandedFamilies] = useState({}); // Fechadas por padrão
  const [loading, setLoading] = useState(true);

  const observacaoOptions = ['Amiga Rebeca', 'Petrolina', 'Teresina', 'Recife', 'Garanhuns', 'Brasília', 'Outros'];

  useEffect(() => {
    const session = localStorage.getItem('currentUser');
    if (!session) {
      router.push('/');
      return;
    }
    const cachedUser = JSON.parse(session);
    const parsed = { id: cachedUser.id, name: cachedUser.name, username: cachedUser.username, role: cachedUser.role };
    localStorage.setItem('currentUser', JSON.stringify(parsed));
    if (parsed.role !== 'admin') {
      router.push('/');
      return;
    }
    setCurrentUser(parsed);
    fetchGuests();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/security/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) });
    localStorage.removeItem('currentUser');
    router.push('/');
  };

  const adminRequest = async (action, payload = {}) => {
    const response = await fetch('/api/security/admin', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'A operação não foi concluída.');
    return result;
  };

  const fetchGuests = async () => {
    setLoading(true);
    try { const result = await adminRequest('guests.list'); setGuests(result.data || []); setExpandedFamilies({}); }
    catch (error) { alert(error.message); }
    finally { setLoading(false); }
  };

  const handleFamilySizeChange = (e) => {
    const val = e.target.value;
    setFamilySizeInput(val);
    const num = parseInt(val);
    if (!isNaN(num) && num > 0 && num <= 15) {
      const current = [...familyMembers];
      if (num > current.length) {
        const added = Array(num - current.length).fill(null).map(() => ({ name: '', category: 'adulto' }));
        setFamilyMembers([...current, ...added]);
      } else {
        setFamilyMembers(current.slice(0, num));
      }
    } else {
      setFamilyMembers([]);
    }
  };

  const handleMemberChange = (index, field, value) => {
    const updated = [...familyMembers];
    updated[index][field] = value;
    setFamilyMembers(updated);
  };

  const toggleExpandFamily = (groupKey) => {
    setExpandedFamilies(prev => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };


  const checkPhoneExists = async (phoneNumber, excludeId = null) => {
    const result = await adminRequest('guest.phone-exists', { phone: phoneNumber, excludeId });
    return result.exists;
  };


  const addIndividual = async (e) => {
    e.preventDefault();
    try {
      if (await checkPhoneExists(phone)) { alert('Telemóvel já cadastrado!'); return; }
      const result = await adminRequest('guest.create', { guest: { name, phone, category, categoria_convite: categoriaConvite, observacao } });
      setGuests([result.data, ...guests]);
      setName(''); setPhone(''); setCategory('adulto'); setCategoriaConvite('REGULARES'); setObservacao('Amiga Rebeca');
    } catch (error) { alert(error.message); }
  };


  const addFamily = async (e) => {
    e.preventDefault();
    try {
      if (await checkPhoneExists(familyPhone)) { alert('Telemóvel já cadastrado!'); return; }
      const validMembers = familyMembers.filter(member => member.name.trim());
      if (!validMembers.length) { alert('Informe o nome de pelo menos um membro.'); return; }
      const result = await adminRequest('family.create', {
        name: familyName, phone: familyPhone, members: validMembers,
        categoriaConvite: familyCategoriaConvite, observacao: familyObservacao
      });
      setGuests([...(result.data || []), ...guests]);
      setFamilyName(''); setFamilyPhone(''); setFamilySizeInput(''); setFamilyMembers([]);
      setFamilyCategoriaConvite('REGULARES'); setFamilyObservacao('Amiga Rebeca');
    } catch (error) { alert(error.message); }
  };

  const startEditing = (guest) => {
    setEditingGuest(guest);
    setEditName(guest.name);
    setEditPhone(guest.phone);
    setEditCategory(guest.category || 'adulto');
    setEditCategoriaConvite(guest.categoria_convite || 'REGULARES');
    setEditObservacao(guest.observacao || 'Amiga Rebeca');
  };


  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingGuest) return;
    try {
      await adminRequest('guest.update', { id: editingGuest.id, changes: {
        name: editName, phone: editPhone, category: editCategory,
        categoria_convite: editCategoriaConvite, observacao: editObservacao
      }});
      await fetchGuests(); setEditingGuest(null);
    } catch (error) { alert(error.message); }
  };

  const startEditingFamilyGroup = (groupKey, members) => {
    setEditingFamilyGroup(groupKey);
    setEditFamilyGroupName(groupKey);
    setEditFamilyGroupPhone(members[0]?.phone || '');
    setEditFamilyGroupCategoria(members[0]?.categoria_convite || 'REGULARES');
    setEditFamilyGroupObs(members[0]?.observacao || 'Amiga Rebeca');
  };


  const saveFamilyGroupEdit = async (e) => {
    e.preventDefault();
    if (!editingFamilyGroup) return;
    try {
      await adminRequest('family.update', {
        oldName: editingFamilyGroup, newName: editFamilyGroupName,
        phone: editFamilyGroupPhone, categoriaConvite: editFamilyGroupCategoria, observacao: editFamilyGroupObs
      });
      await fetchGuests(); setEditingFamilyGroup(null);
    } catch (error) { alert(error.message); }
  };

  const deleteGuest = async (id) => {
    try { await adminRequest('guest.delete', { id }); setGuests(guests.filter(g => g.id !== id)); }
    catch (error) { alert(error.message); }
  };

  const startAddingFamilyMember = (groupKey, members) => {
    setAddingFamilyMember({
      groupKey,
      phone: members[0]?.phone || '',
      categoriaConvite: members[0]?.categoria_convite || 'REGULARES',
      observacao: members[0]?.observacao || 'Amiga Rebeca',
      memberCount: members.length
    });
    setNewFamilyMemberName('');
    setNewFamilyMemberCategory('adulto');
    setExpandedFamilies(prev => ({ ...prev, [groupKey]: true }));
  };


  const addFamilyMember = async (e) => {
    e.preventDefault();
    if (!addingFamilyMember) return;
    try {
      const result = await adminRequest('family.add-member', {
        group: addingFamilyMember.groupKey, name: newFamilyMemberName, category: newFamilyMemberCategory
      });
      setGuests(current => [result.data, ...current]);
      setAddingFamilyMember(null); setNewFamilyMemberName(''); setNewFamilyMemberCategory('adulto');
    } catch (error) { alert(error.message); }
  };

  const deleteFamilyMember = async (id, memberName) => {
    if (!confirm(`Excluir somente ${memberName} deste grupo familiar? Os demais membros serão mantidos.`)) return;
    await deleteGuest(id);
  };


  const deleteFamilyGroup = async (groupKey) => {
    if (!confirm('Remover família inteira?')) return;
    try {
      await adminRequest('family.delete', { group: groupKey });
      setGuests(guests.filter(g => !g.family_group || !g.family_group.includes(groupKey)));
    } catch (error) { alert(error.message); }
  };

  const sendWhatsApp = async (guest, familyMembersList = null, isQrCode = false) => {
    const cleanPhone = guest.phone.replace(/\D/g, '');
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
    const slug = guest.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const rsvpLink = `${baseUrl}/rsvp/${slug}-${guest.id}`;
    const videoLink = `${baseUrl}/convite?id=${encodeURIComponent(guest.id)}`;
    
    let message = '';
    if (isQrCode) {
      const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(guest.qr_code)}`;
      message = encodeURIComponent(`Aniversário De 15 Anos Da Rebeca\n\nOlá, ${guest.name}! Sua presença está confirmada.\n\nEste é seu QR Code pessoal de acesso:\n${qrImageUrl}\n\nInformações do convite:\n${rsvpLink}`);
    } else if (familyMembersList && familyMembersList.length > 1) {
      const namesList = familyMembersList.map(m => m.name).join(', ');
      message = encodeURIComponent(`*Convite: 15 Anos Da Rebeca*\n\nOlá! ${namesList} estão convidados para comemorar os 15 anos da Rebeca.\n\nAssista ao vídeo-convite. Ao final, cada pessoa poderá confirmar sua presença:\n${videoLink}\n\nEsperamos vocês!`);
    } else {
      message = encodeURIComponent(`*Convite: 15 Anos Da Rebeca*\n\nOlá, ${guest.name}! Será uma alegria comemorar os 15 anos da Rebeca com você.\n\nAssista ao vídeo-convite e confirme sua presença ao final:\n${videoLink}\n\nEsperamos você!`);
    }

    const ids = familyMembersList && familyMembersList.length > 1 ? familyMembersList.map(m => m.id) : [guest.id];
    try {
      await adminRequest('guest.sent', { ids });
      setGuests(guests.map(g => ids.includes(g.id) ? { ...g, status_envio: true } : g));
    } catch (error) { alert(error.message); return; }

    window.open(`https://wa.me/55${cleanPhone}?text=${message}`, '_blank');
  };

  const renderInviteStatusBadge = (wasSent, isCompact = false) => {
    if (!wasSent) return null;
    const padding = isCompact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]';
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 font-semibold ${padding}`}
        title="Convite enviado pelo WhatsApp"
      >
        <Check size={isCompact ? 9 : 11} /> Enviado
      </span>
    );
  };

  const renderStatusBadge = (statusValue, isCompact = false) => {
    const st = (statusValue || 'pendente').toLowerCase();
    const padding = isCompact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px] font-semibold';

    if (st === 'confirmado') {
      return <span className={`rounded-full font-semibold bg-green-100 text-green-700 ${padding}`}>Confirmado</span>;
    }
    if (st === 'recusado') {
      return <span className={`rounded-full font-semibold bg-red-100 text-red-700 ${padding}`}>Recusado</span>;
    }
    return <span className={`rounded-full font-semibold bg-amber-100 text-amber-700 ${padding}`}>Pendente</span>;
  };

  // --- FILTROS MÚLTIPLOS ---
  const normalizeFilterValue = (value) => (value || '')
    .toString()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();

  const formatTitleCase = (value) => (value || '')
    .toString()
    .toLocaleLowerCase('pt-BR')
    .replace(/(^|[\s-])([\p{L}])/gu, (_, separator, letter) => separator + letter.toLocaleUpperCase('pt-BR'));

  const toggleFilter = (filterName) => {
    if (normalizeFilterValue(filterName) === 'TODOS') {
      setActiveFilters([]);
      return;
    }
    setActiveFilters(prev => {
      if (prev.includes(filterName)) {
        return prev.filter(f => f !== filterName);
      }
      return [...prev, filterName];
    });
  };

  const normalizedFilters = activeFilters.map(normalizeFilterValue);
  const statusFilters = ['CONFIRMADOS', 'PENDENTES', 'RECUSADOS'];
  const categoryFilters = ['ADULTOS', 'CRIANCAS'];
  const typeFilters = ['REGULARES', 'POSSIBILIDADE'];
  const obsFilters = observacaoOptions.map(normalizeFilterValue);
  const activeStatus = normalizedFilters.filter(f => statusFilters.includes(f));
  const activeCategory = normalizedFilters.filter(f => categoryFilters.includes(f));
  const activeType = normalizedFilters.filter(f => typeFilters.includes(f));
  const activeObs = normalizedFilters.filter(f => obsFilters.includes(f));

  const matchesActiveFilters = (guest) => {
    if (normalizedFilters.length === 0) return true;

    const status = normalizeFilterValue(guest.attendance_status || (guest.confirmed ? 'confirmado' : 'pendente'));
    const category = normalizeFilterValue(guest.category);
    const inviteType = normalizeFilterValue(guest.categoria_convite || 'REGULARES');
    const observation = normalizeFilterValue(guest.observacao);

    const matchesStatus = activeStatus.length === 0 || activeStatus.some(filter =>
      (filter === 'CONFIRMADOS' && status === 'CONFIRMADO') ||
      (filter === 'PENDENTES' && status === 'PENDENTE') ||
      (filter === 'RECUSADOS' && status === 'RECUSADO')
    );
    const matchesCategory = activeCategory.length === 0 || activeCategory.some(filter =>
      (filter === 'ADULTOS' && category === 'ADULTO') ||
      (filter === 'CRIANCAS' && category === 'CRIANCA')
    );
    const matchesType = activeType.length === 0 || activeType.includes(inviteType);
    const matchesObservation = activeObs.length === 0 || activeObs.includes(observation);

    return matchesStatus && matchesCategory && matchesType && matchesObservation;
  };

  const filteredGuests = guests.filter(matchesActiveFilters);

  // --- SEPARAÇÃO E ORDENAÇÃO ALFABÉTICA POR CLASSIFICAÇÃO ---
  const individualGuests = filteredGuests.filter(g => !g.family_group);
  const familyGroupsMap = {};
  filteredGuests.filter(g => g.family_group).forEach(g => {
    const key = g.family_group.replace(/\s*\(\d+\)/g, '').replace('Família ', '').trim();
    if (!familyGroupsMap[key]) familyGroupsMap[key] = [];
    familyGroupsMap[key].push(g);
  });

  const sortedFamilyKeys = Object.keys(familyGroupsMap).sort((a, b) => a.localeCompare(b));

  const regularFamilies = sortedFamilyKeys.filter(key => {
    const tipo = (familyGroupsMap[key][0]?.categoria_convite || 'REGULARES').toUpperCase();
    return tipo === 'REGULARES';
  });

  const possibilityFamilies = sortedFamilyKeys.filter(key => {
    const tipo = (familyGroupsMap[key][0]?.categoria_convite || 'REGULARES').toUpperCase();
    return tipo === 'POSSIBILIDADE';
  });

  const sortedIndividuals = [...individualGuests].sort((a, b) => a.name.localeCompare(b.name));

  const regularIndividuals = sortedIndividuals.filter(g => {
    const tipo = (g.categoria_convite || 'REGULARES').toUpperCase();
    return tipo === 'REGULARES';
  });

  const possibilityIndividuals = sortedIndividuals.filter(g => {
    const tipo = (g.categoria_convite || 'REGULARES').toUpperCase();
    return tipo === 'POSSIBILIDADE';
  });

  const inviteMapItems = guests.map((guest) => {
    const status = (guest.attendance_status || (guest.confirmed ? 'confirmado' : 'pendente')).toLowerCase();
    const sent = Boolean(guest.status_envio);
    const mapStatus = !sent ? 'nao-enviado' : status === 'confirmado' ? 'confirmado' : status === 'recusado' ? 'recusado' : 'pendente';
    return { guest, mapStatus };
  });
  const inviteMapCounts = {
    confirmado: inviteMapItems.filter(item => item.mapStatus === 'confirmado').length,
    pendente: inviteMapItems.filter(item => item.mapStatus === 'pendente').length,
    recusado: inviteMapItems.filter(item => item.mapStatus === 'recusado').length,
    'nao-enviado': inviteMapItems.filter(item => item.mapStatus === 'nao-enviado').length
  };
  const inviteMapStyles = {
    confirmado: { color: 'bg-emerald-500', label: 'Enviado E Confirmado' },
    pendente: { color: 'bg-violet-500', label: 'Enviado, Aguardando Confirmação' },
    recusado: { color: 'bg-red-500', label: 'Enviado E Recusado' },
    'nao-enviado': { color: 'bg-amber-400', label: 'Convite Ainda Não Enviado' }
  };

  // --- MÉTRICAS ---
  const sourceGuestsForMetrics = activeFilters.length > 0 ? filteredGuests : guests;

  const MAX_CONVIDADOS_ADULTOS = 55;
  const adultos = sourceGuestsForMetrics.filter(g => g.category !== 'crianca');
  const adultosConfirmados = adultos.filter(g => g.attendance_status === 'confirmado' || (g.confirmed && !g.attendance_status));
  const adultosPendentes = adultos.filter(g => !g.attendance_status || g.attendance_status === 'pendente');
  const adultosRecusados = adultos.filter(g => g.attendance_status === 'recusado');

  const criancas = sourceGuestsForMetrics.filter(g => g.category === 'crianca');
  const criancasConfirmadas = criancas.filter(g => g.attendance_status === 'confirmado' || (g.confirmed && !g.attendance_status));
  const criancasPendentes = criancas.filter(g => !g.attendance_status || g.attendance_status === 'pendente');
  const criancasRecusadas = criancas.filter(g => g.attendance_status === 'recusado');

  const regularesCount = sourceGuestsForMetrics.filter(g => (g.categoria_convite || 'REGULARES').toUpperCase() === 'REGULARES').length;
  const possibilidadeCount = sourceGuestsForMetrics.filter(g => (g.categoria_convite || '').toUpperCase() === 'POSSIBILIDADE').length;

  const convitesEnviados = sourceGuestsForMetrics.filter(g => g.status_envio === true).length;
  const convitesRecusadosTotal = adultosRecusados.length + criancasRecusadas.length;
  
  const convitesDisponiveis = MAX_CONVIDADOS_ADULTOS - adultosPendentes.length + adultosConfirmados.length;
  const calculoExcedentes = MAX_CONVIDADOS_ADULTOS - adultosPendentes.length + adultosConfirmados.length;
  const excedentesCount = calculoExcedentes < 0 ? Math.abs(calculoExcedentes) : 0;

  // --- GERAÇÃO DE EXCEL (.xlsx) ---
  const getReportGuests = (statusFilter) => filteredGuests.filter(g => {
    const status = (g.attendance_status || (g.confirmed ? 'confirmado' : 'pendente')).toLowerCase();
    if (statusFilter === 'TODOS') return true;
    if (statusFilter === 'CONFIRMADOS') return status === 'confirmado';
    if (statusFilter === 'PENDENTES') return status === 'pendente';
    if (statusFilter === 'RECUSADOS') return status === 'recusado';
    return false;
  });

  const exportExcelFile = (statusFilter) => {
    const targetGuests = getReportGuests(statusFilter);

    if (targetGuests.length === 0) {
      alert(`Nenhum registo encontrado para o status: ${statusFilter}`);
      return;
    }

    const dataToExport = targetGuests.map(g => ({
      'Nome': g.name,
      'Categoria': (g.category || '').toLowerCase() === 'crianca' ? 'Criança' : 'Adulto',
      'Tipo de Convite': g.categoria_convite || 'REGULARES',
      'Grupo Familiar': g.family_group ? g.family_group : '—',
      'WhatsApp': g.phone || '',
      'Status': (g.attendance_status || (g.confirmed ? 'confirmado' : 'pendente')).toUpperCase(),
      'Observação': g.observacao || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `Convidados_${statusFilter}`);
    XLSX.writeFile(workbook, `relatorio_convidados_${statusFilter.toLowerCase()}.xlsx`);
    setIsReportModalOpen(false);
  };

  // --- VISUALIZAR PARA IMPRESSÃO ---
  const openPrintPreview = (statusFilter) => {
    const targetGuests = getReportGuests(statusFilter);

    if (targetGuests.length === 0) {
      alert(`Nenhum registo encontrado para o status: ${statusFilter}`);
      return;
    }

    setPrintPreviewData(targetGuests);
    setPrintPreviewTitle(`Relatório de Convidados - ${statusFilter}`);
    setIsReportModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F4EFE6] p-3 sm:p-6 font-sans overflow-x-hidden">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* CABEÇALHO */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles size={14} className="text-amber-600" /><span className="fairytale-mark"><Flower2 size={14} /></span> Baile Real • Gestão Oficial
            </span>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-800">Painel de Gestão - Aniversário 15 Anos</h1>
            {currentUser && <p className="text-xs text-slate-500 mt-1">Logado Como: <strong className="text-slate-800">{currentUser.name}</strong> (<span className="text-amber-600 uppercase font-bold">{currentUser.role}</span>)</p>}
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => router.push('/dashboard/users')} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all">
              <Users size={14} /> Utilizadores
            </button>
            <button onClick={() => setIsInviteMapOpen(true)} className="bg-blue-100 hover:bg-blue-200 text-blue-900 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all" title="Abrir Mapa Dos Convites" aria-label="Abrir Mapa Dos Convites">
              <LayoutGrid size={14} /> Mapa Dos Convites
            </button>
            <button onClick={() => setIsReportModalOpen(true)} className="bg-slate-900 hover:bg-slate-800 text-amber-200 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border border-amber-500/40">
              <FileSpreadsheet size={14} /> Relatórios & Excel
            </button>
            <button onClick={handleLogout} className="bg-red-50 hover:bg-red-100 text-red-600 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all">
              <LogOut size={14} /> Logoff
            </button>
          </div>
        </div>
        
        {/* Painel Totalizador em Exatamente 6 Colunas */}
        <div className="dashboard-metric-grid">
          <div className="dashboard-metric bg-slate-50 border border-slate-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-slate-200 text-slate-700 rounded-lg shrink-0"><Shield size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-slate-500 uppercase truncate">Máximo</p><p className="text-base font-extrabold text-slate-800">{MAX_CONVIDADOS_ADULTOS}</p></div>
          </div>
          <div className="dashboard-metric bg-amber-50 border border-amber-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-amber-200 text-amber-700 rounded-lg shrink-0"><Send size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-amber-600 uppercase truncate">Enviados</p><p className="text-base font-extrabold text-amber-700">{convitesEnviados}</p></div>
          </div>
          <div className="dashboard-metric bg-blue-50 border border-blue-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-blue-200 text-blue-700 rounded-lg shrink-0"><Users size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-blue-600 uppercase truncate">Disponíveis</p><p className={`text-base font-extrabold ${convitesDisponiveis < 0 ? 'text-red-600' : 'text-blue-700'}`}>{convitesDisponiveis}</p></div>
          </div>
          <div className="dashboard-metric bg-amber-50 border border-amber-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-amber-200 text-amber-700 rounded-lg shrink-0"><AlertTriangle size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-amber-600 uppercase truncate">Excedentes</p><p className="text-base font-extrabold text-amber-700">{excedentesCount}</p></div>
          </div>
          <div className="dashboard-metric bg-green-50 border border-green-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-green-200 text-green-700 rounded-lg shrink-0"><UserCheck size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-green-600 uppercase truncate">Adultos Conf.</p><p className="text-base font-extrabold text-green-700">{adultosConfirmados.length}</p></div>
          </div>
          <div className="dashboard-metric bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-emerald-200 text-emerald-700 rounded-lg shrink-0"><CheckCircle size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-emerald-600 uppercase truncate">Crianças Conf.</p><p className="text-base font-extrabold text-emerald-700">{criancasConfirmadas.length}</p></div>
          </div>
          <div className="dashboard-metric bg-yellow-50 border border-yellow-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-yellow-200 text-yellow-700 rounded-lg shrink-0"><Clock size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-yellow-600 uppercase truncate">Adultos Pend.</p><p className="text-base font-extrabold text-yellow-700">{adultosPendentes.length}</p></div>
          </div>
          <div className="dashboard-metric bg-orange-50 border border-orange-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-orange-200 text-orange-700 rounded-lg shrink-0"><Clock size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-orange-600 uppercase truncate">Crianças Pend.</p><p className="text-base font-extrabold text-orange-700">{criancasPendentes.length}</p></div>
          </div>
          <div className="dashboard-metric bg-red-50 border border-red-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-red-200 text-red-700 rounded-lg shrink-0"><UserX size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-red-600 uppercase truncate">Recusados</p><p className="text-base font-extrabold text-red-700">{convitesRecusadosTotal}</p></div>
          </div>
          <div className="dashboard-metric bg-indigo-50 border border-indigo-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-indigo-200 text-indigo-700 rounded-lg shrink-0"><Bookmark size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-indigo-600 uppercase truncate">Regulares</p><p className="text-base font-extrabold text-indigo-700">{regularesCount}</p></div>
          </div>
          <div className="dashboard-metric bg-purple-50 border border-purple-200 p-2.5 rounded-xl shadow-sm flex items-center gap-2.5">
            <div className="p-2 bg-purple-200 text-purple-700 rounded-lg shrink-0"><Award size={16}/></div>
            <div className="min-w-0"><p className="text-[9px] font-bold text-purple-600 uppercase truncate">Possibilidade</p><p className="text-base font-extrabold text-purple-700">{possibilidadeCount}</p></div>
          </div>
        </div>

        {/* BARRA DE FILTROS MÚLTIPLOS */}
        <div className="dashboard-filter-panel bg-white p-4 rounded-xl shadow-sm border border-gray-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5"><Filter size={14} /> Filtros Múltiplos:</span>
            {activeFilters.length > 0 && (
              <button onClick={() => setActiveFilters([])} className="text-xs text-amber-600 hover:underline font-semibold">Limpar Filtros</button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => toggleFilter('TODOS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${activeFilters.length === 0 ? 'bg-amber-600 text-white border-amber-600 shadow-sm' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-amber-50'}`}
            >
              TODOS
            </button>
            {['ADULTOS', 'CRIANCAS', 'CONFIRMADOS', 'PENDENTES', 'RECUSADOS', 'REGULARES', 'POSSIBILIDADE', ...observacaoOptions].map((filterName) => {
              const isActive = activeFilters.includes(filterName);
              return (
                <button
                  key={formatTitleCase(filterName)}
                  onClick={() => toggleFilter(filterName)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border flex items-center gap-1.5 ${isActive ? 'bg-amber-600 text-white border-amber-600 shadow-sm' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-amber-50'}`}
                >
                  {isActive && <Check size={12} />}
                  {formatTitleCase(filterName)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal para Escolha de Relatório (Excel vs Visualizar para Impressão) */}
        {isReportModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white max-w-md w-full p-6 rounded-2xl shadow-xl space-y-4">
              <h2 className="text-lg font-bold text-slate-800">Centro De Relatórios</h2>
              <p className="text-xs text-slate-500">Escolha o status e a ação desejada (Gerar Excel ou Visualizar para Impressão):</p>
              
              <div className="space-y-3">
                {['TODOS', 'CONFIRMADOS', 'PENDENTES', 'RECUSADOS'].map((statusOpt) => (
                  <div key={statusOpt} className="p-3 bg-slate-50 rounded-xl border flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-700">{statusOpt}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openPrintPreview(statusOpt)}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                      >
                        <Eye size={13} /> Visualizar
                      </button>
                      <button
                        onClick={() => exportExcelFile(statusOpt)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                      >
                        <FileSpreadsheet size={13} /> Excel (.xlsx)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => setIsReportModalOpen(false)} className="w-full bg-gray-100 text-slate-600 py-2.5 rounded-xl text-xs font-bold mt-2">Fechar</button>
            </div>
          </div>
        )}

        {isInviteMapOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6" onClick={(event) => { if (event.target === event.currentTarget) setIsInviteMapOpen(false); }}>
            <section role="dialog" aria-modal="true" aria-labelledby="invite-map-title" className="w-full max-w-5xl max-h-[92vh] overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-2xl">
              <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-7">
                <div>
                  <h2 id="invite-map-title" className="text-xl font-bold text-slate-900">Mapa Dos Convites</h2>
                  <p className="mt-1 text-sm text-slate-600">{inviteMapItems.length} convidados na lista. Cada quadrado representa uma pessoa.</p>
                </div>
                <button type="button" onClick={() => setIsInviteMapOpen(false)} className="flex h-10 w-10 min-h-10 items-center justify-center rounded-full bg-slate-200 text-slate-700 hover:bg-slate-300" title="Fechar Mapa Dos Convites" aria-label="Fechar Mapa Dos Convites">
                  <XCircle size={19} />
                </button>
              </header>
              <div className="max-h-[calc(92vh-88px)] space-y-6 overflow-y-auto p-5 sm:p-7">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {Object.entries(inviteMapStyles).map(([status, config]) => {
                    const isSelected = selectedInviteMapStatus === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setSelectedInviteMapStatus(isSelected ? null : status)}
                        aria-pressed={isSelected}
                        className={`flex min-w-0 items-center gap-3 rounded-2xl border p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${isSelected ? 'border-blue-700 bg-blue-50 shadow-md ring-1 ring-blue-700' : 'border-slate-200 bg-white hover:border-slate-400 hover:shadow-sm'}`}
                      >
                        <span className={`h-4 w-4 shrink-0 rounded ${config.color}`} aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold leading-tight text-slate-700">{config.label}</span>
                          <span className="mt-1 block text-lg font-bold leading-none text-slate-900">{inviteMapCounts[status]}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Mapa De Convidados</div>
                    <button
                      type="button"
                      onClick={() => setSelectedInviteMapStatus('confirmado')}
                      aria-pressed={selectedInviteMapStatus === 'confirmado'}
                      className={`rounded-full px-3 py-2 text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 ${selectedInviteMapStatus === 'confirmado' ? 'bg-emerald-700 text-white' : 'bg-white text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-50'}`}
                    >
                      Ver Confirmados Em Lista ({inviteMapCounts.confirmado})
                    </button>
                  </div>
                  {inviteMapItems.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">Nenhum convidado cadastrado.</p>
                  ) : (
                    <>
                      <p className="mb-3 text-xs text-slate-500">Toque em um quadrado para ver quem está nessa situação.</p>
                      <div className="grid grid-cols-[repeat(auto-fill,minmax(34px,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(40px,1fr))] sm:gap-2.5">
                        {inviteMapItems.map(({ guest, mapStatus }) => {
                          const config = inviteMapStyles[mapStatus];
                          const isSelected = selectedInviteMapStatus === mapStatus;
                          return (
                            <button
                              key={guest.id}
                              type="button"
                              onClick={() => setSelectedInviteMapStatus(isSelected ? null : mapStatus)}
                              className={`aspect-square rounded-lg border border-white shadow-sm transition hover:scale-105 hover:ring-2 hover:ring-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 ${config.color} ${isSelected ? 'ring-2 ring-slate-900 ring-offset-2' : ''}`}
                              title={`${guest.name} — ${config.label}`}
                              aria-label={`${guest.name}: ${config.label}. Mostrar convidados com esse status.`}
                            />
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
                {selectedInviteMapStatus && (
                  <section aria-live="polite" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{inviteMapStyles[selectedInviteMapStatus].label}</h3>
                        <p className="text-xs text-slate-500">{inviteMapCounts[selectedInviteMapStatus]} {inviteMapCounts[selectedInviteMapStatus] === 1 ? 'convidado' : 'convidados'}</p>
                      </div>
                      <button type="button" onClick={() => setSelectedInviteMapStatus(null)} className="rounded-full px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600">
                        Limpar Seleção
                      </button>
                    </div>
                    {inviteMapItems.filter(item => item.mapStatus === selectedInviteMapStatus).length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-slate-500">Nenhum convidado nesta situação.</p>
                    ) : (
                      <ul className="grid max-h-64 gap-2 overflow-y-auto p-3 sm:grid-cols-2">
                        {inviteMapItems.filter(item => item.mapStatus === selectedInviteMapStatus).map(({ guest }) => (
                          <li key={guest.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                            <span className={`h-3 w-3 shrink-0 rounded ${inviteMapStyles[selectedInviteMapStatus].color}`} aria-hidden="true" />
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-slate-800">{guest.name}</span>
                              {guest.family_group && <span className="block truncate text-xs text-slate-500">{guest.family_group}</span>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )}
              </div>
            </section>
          </div>
        )}

        {/* Modal de Pré-Visualização para Impressão */}
        {printPreviewData && (
          <div data-print-root="true" className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white max-w-4xl w-full max-h-[90vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden">
              <div className="print-toolbar p-4 bg-slate-900 text-white flex justify-between items-center">
                <h3 className="font-bold text-sm">{printPreviewTitle}</h3>
                <div className="flex gap-2">
                  <button onClick={() => window.print()} className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                    <Printer size={14} /> Imprimir / Salvar PDF
                  </button>
                  <button onClick={() => setPrintPreviewData(null)} className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold">Fechar</button>
                </div>
              </div>
              
              <div className="print-report-body p-6 overflow-y-auto space-y-4 bg-white text-slate-800">
                <div className="text-center border-b pb-4">
                  <h2 className="text-lg font-bold">Aniversário 15 Anos • Rebeca Guerra</h2>
                  <p className="text-xs text-slate-500">{printPreviewTitle} — Gerado em {new Date().toLocaleDateString()}</p>
                </div>

                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b">
                      <th className="p-2.5 font-bold">Nome</th>
                      <th className="p-2.5 font-bold">Categoria</th>
                      <th className="p-2.5 font-bold">Tipo</th>
                      <th className="p-2.5 font-bold">Grupo Familiar</th>
                      <th className="p-2.5 font-bold">WhatsApp</th>
                      <th className="p-2.5 font-bold">Status</th>
                      <th className="p-2.5 font-bold">Observação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {printPreviewData.map((g, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2.5 font-medium">{g.name}</td>
                        <td className="p-2.5">{(g.category || '').toLowerCase() === 'crianca' ? 'Criança' : 'Adulto'}</td>
                        <td className="p-2.5">{g.categoria_convite || 'REGULARES'}</td>
                        <td className="p-2.5">{g.family_group || '—'}</td>
                        <td className="p-2.5">{g.phone}</td>
                        <td className="p-2.5 uppercase font-bold text-[11px]">{g.attendance_status || (g.confirmed ? 'confirmado' : 'pendente')}</td>
                        <td className="p-2.5">{g.observacao || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Edição Individual */}
        {editingGuest && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white max-w-md w-full p-6 rounded-2xl shadow-xl space-y-4">
              <h2 className="text-xl font-bold text-slate-800">Editar Convidado</h2>
              <form onSubmit={saveEdit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nome</label>
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">WhatsApp</label>
                  <input type="tel" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Categoria</label>
                    <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm bg-white">
                      <option value="adulto">Adulto</option>
                      <option value="crianca">Criança (&lt;9 Anos)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo De Convite</label>
                    <select value={editCategoriaConvite} onChange={(e) => setEditCategoriaConvite(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm bg-white">
                      <option value="REGULARES">REGULARES</option>
                      <option value="POSSIBILIDADE">POSSIBILIDADE</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Observação</label>
                  <select value={editObservacao} onChange={(e) => setEditObservacao(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm bg-white">
                    {observacaoOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="flex-1 bg-amber-600 text-white py-2.5 rounded-lg font-medium text-sm">Salvar</button>
                  <button type="button" onClick={() => setEditingGuest(null)} className="flex-1 bg-gray-100 py-2.5 rounded-lg font-medium text-sm">Cancelar</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Edição de Grupo Familiar Inteiro */}
        {editingFamilyGroup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white max-w-md w-full p-6 rounded-2xl shadow-xl space-y-4">
              <h2 className="text-xl font-bold text-slate-800">Editar Grupo Familiar: {editingFamilyGroup}</h2>
              <form onSubmit={saveFamilyGroupEdit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nome Da Família / Grupo</label>
                  <input type="text" value={editFamilyGroupName} onChange={(e) => setEditFamilyGroupName(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">WhatsApp Do Responsável</label>
                  <input type="tel" value={editFamilyGroupPhone} onChange={(e) => setEditFamilyGroupPhone(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo De Convite (Geral)</label>
                  <select value={editFamilyGroupCategoria} onChange={(e) => setEditFamilyGroupCategoria(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm bg-white">
                    <option value="REGULARES">REGULARES</option>
                    <option value="POSSIBILIDADE">POSSIBILIDADE</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Observação Do Grupo</label>
                  <select value={editFamilyGroupObs} onChange={(e) => setEditFamilyGroupObs(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm bg-white">
                    {observacaoOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="flex-1 bg-amber-600 text-white py-2.5 rounded-lg font-medium text-sm">Salvar Alterações</button>
                  <button type="button" onClick={() => setEditingFamilyGroup(null)} className="flex-1 bg-gray-100 py-2.5 rounded-lg font-medium text-sm">Cancelar</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal para adicionar um membro individual a um grupo familiar */}
        {addingFamilyMember && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white max-w-md w-full p-6 rounded-2xl shadow-xl space-y-4">
              <h2 className="text-xl font-bold text-slate-800">Adicionar membro à Família {addingFamilyMember.groupKey}</h2>
              <p className="text-sm text-slate-500">
                O novo convidado será incluído apenas neste grupo e usará o WhatsApp do responsável ({addingFamilyMember.phone}).
              </p>
              <form onSubmit={addFamilyMember} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nome do convidado</label>
                  <input
                    type="text"
                    value={newFamilyMemberName}
                    onChange={(e) => setNewFamilyMemberName(e.target.value)}
                    className="w-full border rounded-lg p-2.5 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Categoria</label>
                  <select
                    value={newFamilyMemberCategory}
                    onChange={(e) => setNewFamilyMemberCategory(e.target.value)}
                    className="w-full border rounded-lg p-2.5 text-sm bg-white"
                  >
                    <option value="adulto">Adulto</option>
                    <option value="crianca">Criança (&lt;9 Anos)</option>
                  </select>
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="flex-1 bg-amber-600 text-white py-2.5 rounded-lg font-medium text-sm">Adicionar membro</button>
                  <button type="button" onClick={() => setAddingFamilyMember(null)} className="flex-1 bg-gray-100 py-2.5 rounded-lg font-medium text-sm">Cancelar</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Abas de Cadastro com Observação (Select) e Categoria */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex gap-4 mb-6 border-b pb-4">
            <button onClick={() => setTab('individual')} className={`px-5 py-2.5 rounded-lg font-medium text-sm ${tab === 'individual' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-slate-600'}`}>Cadastrar Individual</button>
            <button onClick={() => setTab('family')} className={`px-5 py-2.5 rounded-lg font-medium text-sm ${tab === 'family' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-slate-600'}`}>Cadastrar Família</button>
          </div>

          {tab === 'individual' && (
            <form onSubmit={addIndividual} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input type="text" placeholder="Nome completo" value={name} onChange={(e) => setName(e.target.value)} className="border rounded-lg p-3 text-sm" required />
                <input type="tel" placeholder="WhatsApp" value={phone} onChange={(e) => setPhone(e.target.value)} className="border rounded-lg p-3 text-sm" required />
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="border rounded-lg p-3 text-sm bg-white">
                  <option value="adulto">Adulto</option>
                  <option value="crianca">Criança (&lt;9 Anos)</option>
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select value={categoriaConvite} onChange={(e) => setCategoriaConvite(e.target.value)} className="border rounded-lg p-3 text-sm bg-white">
                  <option value="REGULARES">REGULARES</option>
                  <option value="POSSIBILIDADE">POSSIBILIDADE</option>
                </select>
                <select value={observacao} onChange={(e) => setObservacao(e.target.value)} className="border rounded-lg p-3 text-sm bg-white">
                  {observacaoOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <button type="submit" className="w-full bg-amber-600 text-white py-3 rounded-lg font-medium text-sm">Adicionar Convidado</button>
            </form>
          )}

          {tab === 'family' && (
            <form onSubmit={addFamily} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input type="text" placeholder="Sobrenome da Família" value={familyName} onChange={(e) => setFamilyName(e.target.value)} className="border rounded-lg p-3 text-sm" required />
                <input type="tel" placeholder="WhatsApp do Responsável" value={familyPhone} onChange={(e) => setFamilyPhone(e.target.value)} className="border rounded-lg p-3 text-sm" required />
                <input type="number" min="0" max="15" value={familySizeInput} onChange={handleFamilySizeChange} placeholder="Qtd Membros" className="border rounded-lg p-3 text-sm" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select value={familyCategoriaConvite} onChange={(e) => setFamilyCategoriaConvite(e.target.value)} className="border rounded-lg p-3 text-sm bg-white">
                  <option value="REGULARES">REGULARES</option>
                  <option value="POSSIBILIDADE">POSSIBILIDADE</option>
                </select>
                <select value={familyObservacao} onChange={(e) => setFamilyObservacao(e.target.value)} className="border rounded-lg p-3 text-sm bg-white">
                  {observacaoOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              {familyMembers.length > 0 && (
                <div className="bg-amber-50 p-4 rounded-xl space-y-3">
                  {familyMembers.map((m, i) => (
                    <div key={i} className="flex gap-3">
                      <input type="text" placeholder={`Nome do Membro ${i + 1}`} value={m.name} onChange={(e) => handleMemberChange(i, 'name', e.target.value)} className="flex-1 border bg-white rounded-lg p-2.5 text-sm" required />
                      <select value={m.category} onChange={(e) => handleMemberChange(i, 'category', e.target.value)} className="w-40 border bg-white rounded-lg p-2.5 text-sm">
                        <option value="adulto">Adulto</option>
                        <option value="crianca">Criança (&lt;9 Anos)</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
              <button type="submit" className="w-full bg-amber-600 text-white py-3 rounded-lg font-medium text-sm">Cadastrar Família</button>
            </form>
          )}
        </div>

        {/* Tabela de Convidados */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="w-full overflow-x-hidden">
            <table className="guest-table w-full text-left border-collapse table-auto">
              <thead className="bg-slate-50 border-b text-slate-600 text-[11px]">
                <tr>
                  <th className="p-2.5 font-medium">Convidado / Família</th>
                  <th className="p-2.5 font-medium">Categoria</th>
                  <th className="p-2.5 font-medium">Tipo</th>
                  <th className="p-2.5 font-medium">WhatsApp</th>
                  <th className="p-2.5 font-medium">Status</th>
                  <th className="p-2.5 font-medium">Observação</th>
                  <th className="p-2.5 font-medium">QR Code</th>
                  <th className="p-2.5 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {loading ? (
                  <tr><td colSpan="8" className="p-8 text-center text-gray-500">A Carregar...</td></tr>
                ) : (
                  <>
                    {/* 1. FAMÍLIAS REGULARES */}
                    {regularFamilies.map(groupKey => {
                      const members = familyGroupsMap[groupKey];
                      const isExpanded = expandedFamilies[groupKey];
                      const confirmedCount = members.filter(m => {
                        const st = m.attendance_status || (m.confirmed ? 'confirmado' : 'pendente');
                        return st.toLowerCase() === 'confirmado';
                      }).length;
                      const tipoConvite = members[0]?.categoria_convite || 'REGULARES';
                      const sentCount = members.filter(member => member.status_envio === true).length;
                      return (
                        <Fragment key={groupKey}>
                          <tr className="guest-family-summary bg-amber-50/30 border-t-2 border-amber-100">
                            <td className="p-2.5 font-bold text-slate-800" colSpan="2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button onClick={() => toggleExpandFamily(groupKey)} className="text-amber-600 bg-white p-1 rounded-md border">{isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</button>
                                <span className="truncate">Família {groupKey}</span>
                                <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded-full">{members.length} membros</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${sentCount === members.length ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{sentCount}/{members.length} convites enviados</span>
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">{tipoConvite}</span>
                              </div>
                            </td>
                            <td className="p-2.5 text-[11px] text-slate-600 truncate" colSpan="2">Resp: {members[0]?.phone}</td>
                            <td className="p-2.5"><span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">{confirmedCount}/{members.length} Conf.</span></td>
                            <td className="p-2.5 text-[11px] text-slate-500 truncate" colSpan="1">{members[0]?.observacao || '—'}</td>
                            <td className="p-2.5 text-right space-x-1.5 whitespace-nowrap" colSpan="2">
                              <button onClick={() => startAddingFamilyMember(groupKey, members)} className="guest-row-action bg-amber-100 text-amber-800" title="Adicionar membro à família" aria-label={`Adicionar membro à família ${groupKey}`}><UserPlus size={16} /></button>
                              <button onClick={() => startEditingFamilyGroup(groupKey, members)} className="guest-row-action bg-blue-100 text-blue-700" title="Editar dados da família" aria-label={`Editar família ${groupKey}`}><Edit3 size={16} /></button>
                              <button onClick={() => sendWhatsApp(members[0], members, false)} className="guest-row-action bg-emerald-600 text-white" title="Enviar convite pelo WhatsApp" aria-label={`Enviar convite para a família ${groupKey}`}><Send size={16} /></button>
                              <button onClick={() => deleteFamilyGroup(groupKey)} className="guest-row-action text-red-500 hover:text-red-700" title="Excluir família" aria-label={`Excluir família ${groupKey}`}><Trash2 size={16} /></button>
                            </td>
                          </tr>
                          {isExpanded && members.map(m => {
                            const memberSt = m.attendance_status || (m.confirmed ? 'confirmado' : 'pendente');
                            const formattedCategory = (m.category || '').toLowerCase() === 'crianca' ? 'Criança' : 'Adulto';
                            return (
                              <tr key={m.id} className="guest-member-row bg-white border-l-4 border-l-amber-400">
                                <td className="p-2.5 pl-6 text-slate-700 font-medium truncate" colSpan="2">{m.name}</td>
                                <td className="p-2.5"><span className="text-[10px] px-1.5 py-0.5 bg-slate-100 rounded">{formattedCategory}</span></td>
                                <td className="p-2.5 text-[11px] text-slate-500 truncate">{m.phone}</td>
                                <td className="p-2.5"><div className="flex flex-col items-start gap-1">{renderStatusBadge(memberSt, true)}{renderInviteStatusBadge(m.status_envio, true)}</div></td>
                                <td className="p-2.5 text-[11px] text-slate-500 truncate">{m.observacao || '—'}</td>
                                <td className="p-2.5"><div className="w-8 h-8 bg-white p-0.5 border rounded"><QRCodeSVG value={m.qr_code} size={64} style={{ width: '100%', height: '100%' }} /></div></td>
                                <td className="p-2.5 text-right space-x-1 whitespace-nowrap">
                                  <button
                                    onClick={() => sendWhatsApp(m, null, false)}
                                    className={`p-1 rounded ${m.status_envio ? 'text-emerald-700 bg-emerald-100' : 'text-white bg-emerald-600'}`}
                                    title={m.status_envio ? 'Reenviar convite individual' : 'Enviar convite individual'}
                                    aria-label={m.status_envio ? `Reenviar convite para ${m.name}` : `Enviar convite para ${m.name}`}
                                  ><Send size={13}/></button>
                                  {memberSt.toLowerCase() === 'confirmado' && (
                                    <button onClick={() => sendWhatsApp(m, null, true)} className="p-1 bg-purple-600 text-white rounded" title="Enviar QR Code"><QrCode size={13}/></button>
                                  )}
                                  <button onClick={() => startEditing(m)} className="p-1 text-blue-400" title="Editar membro"><Edit3 size={13}/></button>
                                  <button onClick={() => deleteFamilyMember(m.id, m.name)} className="p-1 text-red-400" title={`Excluir somente ${m.name} do grupo`} aria-label={`Excluir somente ${m.name} do grupo familiar`}><Trash2 size={13}/></button>
                                </td>
                              </tr>
                            );
                          })}
                        </Fragment>
                      );
                    })}

                    {/* 2. FAMÍLIAS POSSIBILIDADE */}
                    {possibilityFamilies.map(groupKey => {
                      const members = familyGroupsMap[groupKey];
                      const isExpanded = expandedFamilies[groupKey];
                      const confirmedCount = members.filter(m => {
                        const st = m.attendance_status || (m.confirmed ? 'confirmado' : 'pendente');
                        return st.toLowerCase() === 'confirmado';
                      }).length;
                      const tipoConvite = members[0]?.categoria_convite || 'POSSIBILIDADE';
                      const sentCount = members.filter(member => member.status_envio === true).length;
                      return (
                        <Fragment key={groupKey}>
                          <tr className="bg-amber-50/30 border-t-2 border-amber-100">
                            <td className="p-2.5 font-bold text-slate-800" colSpan="2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button onClick={() => toggleExpandFamily(groupKey)} className="text-amber-600 bg-white p-1 rounded-md border">{isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</button>
                                <span className="truncate">Família {groupKey}</span>
                                <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded-full">{members.length} membros</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${sentCount === members.length ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{sentCount}/{members.length} convites enviados</span>
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800">{tipoConvite}</span>
                              </div>
                            </td>
                            <td className="p-2.5 text-[11px] text-slate-600 truncate" colSpan="2">Resp: {members[0]?.phone}</td>
                            <td className="p-2.5"><span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">{confirmedCount}/{members.length} Conf.</span></td>
                            <td className="p-2.5 text-[11px] text-slate-500 truncate" colSpan="1">{members[0]?.observacao || '—'}</td>
                            <td className="p-2.5 text-right space-x-1.5 whitespace-nowrap" colSpan="2">
                              <button onClick={() => startAddingFamilyMember(groupKey, members)} className="guest-row-action bg-amber-100 text-amber-800" title="Adicionar membro à família" aria-label={`Adicionar membro à família ${groupKey}`}><UserPlus size={16} /></button>
                              <button onClick={() => startEditingFamilyGroup(groupKey, members)} className="guest-row-action bg-blue-100 text-blue-700" title="Editar dados da família" aria-label={`Editar família ${groupKey}`}><Edit3 size={16} /></button>
                              <button onClick={() => sendWhatsApp(members[0], members, false)} className="guest-row-action bg-emerald-600 text-white" title="Enviar convite pelo WhatsApp" aria-label={`Enviar convite para a família ${groupKey}`}><Send size={16} /></button>
                              <button onClick={() => deleteFamilyGroup(groupKey)} className="guest-row-action text-red-500 hover:text-red-700" title="Excluir família" aria-label={`Excluir família ${groupKey}`}><Trash2 size={16} /></button>
                            </td>
                          </tr>
                          {isExpanded && members.map(m => {
                            const memberSt = m.attendance_status || (m.confirmed ? 'confirmado' : 'pendente');
                            const formattedCategory = (m.category || '').toLowerCase() === 'crianca' ? 'Criança' : 'Adulto';
                            return (
                              <tr key={m.id} className="bg-white border-l-4 border-l-amber-400">
                                <td className="p-2.5 pl-6 text-slate-700 font-medium truncate" colSpan="2">{m.name}</td>
                                <td className="p-2.5"><span className="text-[10px] px-1.5 py-0.5 bg-slate-100 rounded">{formattedCategory}</span></td>
                                <td className="p-2.5 text-[11px] text-slate-500 truncate">{m.phone}</td>
                                <td className="p-2.5"><div className="flex flex-col items-start gap-1">{renderStatusBadge(memberSt, true)}{renderInviteStatusBadge(m.status_envio, true)}</div></td>
                                <td className="p-2.5 text-[11px] text-slate-500 truncate">{m.observacao || '—'}</td>
                                <td className="p-2.5"><div className="w-8 h-8 bg-white p-0.5 border rounded"><QRCodeSVG value={m.qr_code} size={64} style={{ width: '100%', height: '100%' }} /></div></td>
                                <td className="p-2.5 text-right space-x-1 whitespace-nowrap">
                                  <button
                                    onClick={() => sendWhatsApp(m, null, false)}
                                    className={`p-1 rounded ${m.status_envio ? 'text-emerald-700 bg-emerald-100' : 'text-white bg-emerald-600'}`}
                                    title={m.status_envio ? 'Reenviar convite individual' : 'Enviar convite individual'}
                                    aria-label={m.status_envio ? `Reenviar convite para ${m.name}` : `Enviar convite para ${m.name}`}
                                  ><Send size={13}/></button>
                                  {memberSt.toLowerCase() === 'confirmado' && (
                                    <button onClick={() => sendWhatsApp(m, null, true)} className="p-1 bg-purple-600 text-white rounded" title="Enviar QR Code"><QrCode size={13}/></button>
                                  )}
                                  <button onClick={() => startEditing(m)} className="p-1 text-blue-400" title="Editar membro"><Edit3 size={13}/></button>
                                  <button onClick={() => deleteFamilyMember(m.id, m.name)} className="p-1 text-red-400" title={`Excluir somente ${m.name} do grupo`} aria-label={`Excluir somente ${m.name} do grupo familiar`}><Trash2 size={13}/></button>
                                </td>
                              </tr>
                            );
                          })}
                        </Fragment>
                      );
                    })}

                    {/* 3. INDIVIDUAL REGULARES */}
                    {regularIndividuals.map((guest) => {
                      const st = guest.attendance_status || (guest.confirmed ? 'confirmado' : 'pendente');
                      const formattedCategory = (guest.category || '').toLowerCase() === 'crianca' ? 'Criança' : 'Adulto';
                      const tipoConvite = guest.categoria_convite || 'REGULARES';
                      return (
                        <tr key={guest.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-medium text-slate-800 truncate">{guest.name}</td>
                          <td className="p-2.5"><span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${guest.category === 'crianca' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100'}`}>{formattedCategory}</span></td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">{tipoConvite}</span></td>
                          <td className="p-2.5 text-slate-600 text-[11px] truncate">{guest.phone}</td>
                          <td className="p-2.5"><div className="flex flex-col items-start gap-1">{renderStatusBadge(st)}{renderInviteStatusBadge(guest.status_envio)}</div></td>
                          <td className="p-2.5 text-[11px] text-slate-500 truncate">{guest.observacao || '—'}</td>
                          <td className="p-2.5"><div className="w-8 h-8 bg-white p-0.5 border rounded-md"><QRCodeSVG value={guest.qr_code} size={64} style={{ width: '100%', height: '100%' }} /></div></td>
                          <td className="p-2.5 text-right space-x-1 whitespace-nowrap">
                            {st.toLowerCase() === 'confirmado' ? (
                              <button onClick={() => sendWhatsApp(guest, null, true)} className="guest-row-action bg-purple-600 text-white" title="Enviar QR Code pelo WhatsApp" aria-label={`Enviar QR Code de ${guest.name}`}><QrCode size={16} /></button>
                            ) : (
                              <button onClick={() => sendWhatsApp(guest, null, false)} className="guest-row-action bg-emerald-600 text-white" title="Enviar convite pelo WhatsApp" aria-label={`Enviar convite para ${guest.name}`}><Send size={16} /></button>
                            )}
                            <button onClick={() => startEditing(guest)} className="guest-row-action bg-blue-100 text-blue-700" title="Editar convidado" aria-label={`Editar ${guest.name}`}><Edit3 size={16} /></button>
                            <button onClick={() => deleteGuest(guest.id)} className="guest-row-action text-red-500 hover:text-red-700" title="Excluir convidado" aria-label={`Excluir ${guest.name}`}><Trash2 size={16} /></button>
                          </td>
                        </tr>
                      );
                    })}

                    {/* 4. INDIVIDUAL POSSIBILIDADE */}
                    {possibilityIndividuals.map((guest) => {
                      const st = guest.attendance_status || (guest.confirmed ? 'confirmado' : 'pendente');
                      const formattedCategory = (guest.category || '').toLowerCase() === 'crianca' ? 'Criança' : 'Adulto';
                      const tipoConvite = guest.categoria_convite || 'POSSIBILIDADE';
                      return (
                        <tr key={guest.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-medium text-slate-800 truncate">{guest.name}</td>
                          <td className="p-2.5"><span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${guest.category === 'crianca' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100'}`}>{formattedCategory}</span></td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">{tipoConvite}</span></td>
                          <td className="p-2.5 text-slate-600 text-[11px] truncate">{guest.phone}</td>
                          <td className="p-2.5"><div className="flex flex-col items-start gap-1">{renderStatusBadge(st)}{renderInviteStatusBadge(guest.status_envio)}</div></td>
                          <td className="p-2.5 text-[11px] text-slate-500 truncate">{guest.observacao || '—'}</td>
                          <td className="p-2.5"><div className="w-8 h-8 bg-white p-0.5 border rounded-md"><QRCodeSVG value={guest.qr_code} size={64} style={{ width: '100%', height: '100%' }} /></div></td>
                          <td className="p-2.5 text-right space-x-1 whitespace-nowrap">
                            {st.toLowerCase() === 'confirmado' ? (
                              <button onClick={() => sendWhatsApp(guest, null, true)} className="guest-row-action bg-purple-600 text-white" title="Enviar QR Code pelo WhatsApp" aria-label={`Enviar QR Code de ${guest.name}`}><QrCode size={16} /></button>
                            ) : (
                              <button onClick={() => sendWhatsApp(guest, null, false)} className="guest-row-action bg-emerald-600 text-white" title="Enviar convite pelo WhatsApp" aria-label={`Enviar convite para ${guest.name}`}><Send size={16} /></button>
                            )}
                            <button onClick={() => startEditing(guest)} className="guest-row-action bg-blue-100 text-blue-700" title="Editar convidado" aria-label={`Editar ${guest.name}`}><Edit3 size={16} /></button>
                            <button onClick={() => deleteGuest(guest.id)} className="guest-row-action text-red-500 hover:text-red-700" title="Excluir convidado" aria-label={`Excluir ${guest.name}`}><Trash2 size={16} /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}