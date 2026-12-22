import { NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/server-security';

function validId(id) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id); }

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ error: 'Convite inválido.' }, { status: 404 });
  const supabase = getAdminClient();
  const { data: guest, error } = await supabase.from('guests')
    .select('id,name,category,confirmed,attendance_status,family_group')
    .eq('id', id).maybeSingle();
  if (error || !guest) return NextResponse.json({ error: 'Convite não encontrado.' }, { status: 404 });

  let members = [guest];
  if (guest.family_group) {
    const { data, error: familyError } = await supabase.from('guests')
      .select('id,name,category,confirmed,attendance_status,family_group')
      .eq('family_group', guest.family_group).order('name');
    if (familyError) return NextResponse.json({ error: 'Não foi possível carregar a família.' }, { status: 500 });
    members = data || [guest];
  }
  return NextResponse.json({ guest, members });
}

export async function PATCH(request, { params }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: 'Origem inválida.' }, { status: 403 });
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ error: 'Convite inválido.' }, { status: 404 });
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 }); }
  if (!['confirmado', 'recusado', 'pendente'].includes(body.status)) return NextResponse.json({ error: 'Status inválido.' }, { status: 400 });

  const supabase = getAdminClient();
  const { error } = await supabase.from('guests').update({
    attendance_status: body.status,
    confirmed: body.status === 'confirmado'
  }).eq('id', id);
  if (error) return NextResponse.json({ error: 'Não foi possível atualizar a confirmação.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
