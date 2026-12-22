import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { getAdminClient, getAdminSession, hashPassword } from '@/lib/server-security';

function fail(message, status = 400) { return NextResponse.json({ error: message }, { status }); }
function cleanPhone(value) { return String(value || '').replace(/\D/g, '').slice(0, 20); }

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return fail('Origem inválida.', 403);
  let body;
  try { body = await request.json(); } catch { return fail('Requisição inválida.'); }

  const gateAction = String(body?.action || '').startsWith('gate.');
  const user = await getAdminSession(request, gateAction ? ['admin', 'portaria'] : ['admin']);
  if (!user) return fail('Sessão inválida ou sem permissão.', 401);

  const supabase = getAdminClient();
  try {
    switch (body.action) {
      case 'guests.list': {
        const { data, error } = await supabase.from('guests').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        return NextResponse.json({ data: data || [] });
      }
      case 'guest.phone-exists': {
        const phone = cleanPhone(body.phone);
        if (!phone) return NextResponse.json({ exists: false });
        const { data, error } = await supabase.from('guests').select('id,phone');
        if (error) throw error;
        return NextResponse.json({ exists: (data || []).some(item => item.id !== body.excludeId && cleanPhone(item.phone) === phone) });
      }
      case 'guest.create': {
        const guest = body.guest || {};
        const name = String(guest.name || '').trim().slice(0, 120);
        const phone = cleanPhone(guest.phone);
        if (!name || !phone) return fail('Nome e telefone são obrigatórios.');
        const { data, error } = await supabase.from('guests').insert({
          name, phone, category: guest.category === 'crianca' ? 'crianca' : 'adulto', family_group: null,
          attendance_status: 'pendente', confirmed: false,
          qr_code: `EVENTO: Aniversário 15 Anos Rebeca Guerra | CONVIDADO: ${name.replace(/[^a-zA-Z0-9 ]/g, '')} | STATUS: Pessoal e Intransferível`,
          categoria_convite: guest.categoria_convite === 'POSSIBILIDADE' ? 'POSSIBILIDADE' : 'REGULARES',
          observacao: String(guest.observacao || '').slice(0, 120), status_envio: false
        }).select().single();
        if (error) throw error;
        return NextResponse.json({ data });
      }
      case 'family.create': {
        const name = String(body.name || '').trim().slice(0, 100);
        const phone = cleanPhone(body.phone);
        const members = Array.isArray(body.members) ? body.members.slice(0, 15) : [];
        if (!name || !phone || !members.length) return fail('Informe a família, o telefone e pelo menos um membro.');
        const group = `Família ${name}`;
        const rows = members.filter(m => String(m.name || '').trim()).map(m => ({
          name: String(m.name).trim().slice(0, 120), phone, category: m.category === 'crianca' ? 'crianca' : 'adulto',
          family_group: group, attendance_status: 'pendente', confirmed: false,
          categoria_convite: body.categoriaConvite === 'POSSIBILIDADE' ? 'POSSIBILIDADE' : 'REGULARES',
          observacao: String(body.observacao || '').slice(0, 120), status_envio: false,
          qr_code: `EVENTO: Aniversário 15 Anos Rebeca Guerra | CONVIDADO: ${String(m.name).trim().replace(/[^a-zA-Z0-9 ]/g, '')} (${group}) | STATUS: Pessoal e Intransferível`
        }));
        if (!rows.length) return fail('Informe o nome de pelo menos um membro.');
        const { data, error } = await supabase.from('guests').insert(rows).select();
        if (error) throw error;
        return NextResponse.json({ data });
      }
      case 'guest.update': {
        const changes = body.changes || {};
        const update = {};
        if (typeof changes.name === 'string') update.name = changes.name.trim().slice(0, 120);
        if (typeof changes.phone === 'string') update.phone = cleanPhone(changes.phone);
        if (['adulto','crianca'].includes(changes.category)) update.category = changes.category;
        if (['REGULARES','POSSIBILIDADE'].includes(changes.categoria_convite)) update.categoria_convite = changes.categoria_convite;
        if (typeof changes.observacao === 'string') update.observacao = changes.observacao.slice(0, 120);
        if (update.name) update.qr_code = `EVENTO: Aniversário 15 Anos Rebeca Guerra | CONVIDADO: ${update.name.replace(/[^a-zA-Z0-9 ]/g, '')} | STATUS: Pessoal e Intransferível`;
        const { error } = await supabase.from('guests').update(update).eq('id', body.id);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }
      case 'family.update': {
        const oldName = `Família ${String(body.oldName || '').trim()}`;
        const newName = `Família ${String(body.newName || '').trim()}`;
        if (oldName.length < 9 || newName.length < 9) return fail('Nome da família inválido.');
        const { error } = await supabase.from('guests').update({
          family_group: newName, phone: cleanPhone(body.phone),
          categoria_convite: body.categoriaConvite === 'POSSIBILIDADE' ? 'POSSIBILIDADE' : 'REGULARES',
          observacao: String(body.observacao || '').slice(0, 120)
        }).eq('family_group', oldName);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }
      case 'family.add-member': {
        const group = `Família ${String(body.group || '').trim()}`;
        const name = String(body.name || '').trim().slice(0, 120);
        const { data: existing, error: readError } = await supabase.from('guests').select('id,name,phone,categoria_convite,observacao').eq('family_group', group);
        if (readError) throw readError;
        if (!name || (existing || []).length >= 15) return fail('Nome inválido ou limite de membros atingido.');
        if ((existing || []).some(m => m.name.toLowerCase() === name.toLowerCase())) return fail('Já existe um membro com esse nome na família.');
        const first = existing?.[0];
        const { data, error } = await supabase.from('guests').insert({
          name, phone: first?.phone || '', category: body.category === 'crianca' ? 'crianca' : 'adulto',
          family_group: group, attendance_status: 'pendente', confirmed: false,
          categoria_convite: first?.categoria_convite || 'REGULARES', observacao: first?.observacao || '',
          status_envio: false, qr_code: `EVENTO: Aniversário 15 Anos Rebeca Guerra | CONVIDADO: ${name.replace(/[^a-zA-Z0-9 ]/g, '')} (${group}) | STATUS: Pessoal e Intransferível`
        }).select().single();
        if (error) throw error;
        return NextResponse.json({ data });
      }
      case 'guest.delete': {
        const { error } = await supabase.from('guests').delete().eq('id', body.id);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }
      case 'family.delete': {
        if (!String(body.group || '').trim()) return fail('Família inválida.');
        const { error } = await supabase.from('guests').delete().eq('family_group', `Família ${String(body.group).trim()}`);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }
      case 'guest.sent': {
        const ids = Array.isArray(body.ids) ? body.ids.slice(0, 20) : [];
        if (!ids.length) return fail('Nenhum convidado informado.');
        const { error } = await supabase.from('guests').update({ status_envio: true }).in('id', ids);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }
      case 'users.list': {
        const { data, error } = await supabase.from('system_users').select('id,name,phone,username,role,status,created_at').order('created_at', { ascending: false });
        if (error) throw error;
        return NextResponse.json({ data: data || [] });
      }
      case 'user.update': {
        const patch = {};
        if (typeof body.name === 'string') patch.name = body.name.trim().slice(0, 120);
        if (['admin','portaria'].includes(body.role)) patch.role = body.role;
        if (['aprovado','pendente'].includes(body.status)) patch.status = body.status;
        if (typeof body.password === 'string' && body.password.length >= 10) {
          patch.password = null; patch.password_hash = hashPassword(body.password);
        }
        if (!Object.keys(patch).length) return fail('Nenhuma alteração válida.');
        const { error } = await supabase.from('system_users').update(patch).eq('id', body.id);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }
      case 'user.reset-password': {
        const password = randomBytes(12).toString('base64url');
        const { error } = await supabase.from('system_users').update({
          password: null, password_hash: hashPassword(password)
        }).eq('id', body.id);
        if (error) throw error;
        return NextResponse.json({ password });
      }
      case 'user.delete': {
        const { error } = await supabase.from('system_users').delete().eq('id', body.id);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }
      case 'gate.lookup': {
        const qr = String(body.qr || '').trim();
        if (!qr) return fail('QR Code inválido.');
        const { data, error } = await supabase.from('guests').select('id,name,phone,family_group,confirmed,attendance_status,checked_in,qr_code').eq('qr_code', qr).maybeSingle();
        if (error) throw error;
        return NextResponse.json({ data });
      }
      case 'gate.checkin': {
        const { data: guest, error: lookupError } = await supabase.from('guests')
          .select('id,confirmed,attendance_status,checked_in').eq('id', body.id).maybeSingle();
        if (lookupError) throw lookupError;
        if (!guest) return fail('Convidado não encontrado.', 404);
        if (!(guest.attendance_status === 'confirmado' || (guest.confirmed && !guest.attendance_status))) {
          return NextResponse.json({ result: 'not-confirmed' });
        }
        if (guest.checked_in) return NextResponse.json({ result: 'already-used' });
        const { data, error } = await supabase.from('guests').update({ checked_in: true })
          .eq('id', body.id).eq('checked_in', false).select('id').maybeSingle();
        if (error) throw error;
        return NextResponse.json({ result: data ? 'admitted' : 'already-used' });
      }
      default:
        return fail('Ação não suportada.', 404);
    }
  } catch (error) {
    console.error('Erro na API protegida:', error);
    return fail('Não foi possível concluir a operação.', 500);
  }
}
