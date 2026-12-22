import { NextResponse } from 'next/server';
import { randomInt } from 'node:crypto';
import { getAdminClient, signPayload, verifyPayload } from '@/lib/server-security';

const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' };

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: 'Origem inválida.' }, { status: 403 });
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 }); }

  if (body.action === 'request-code') {
    const phone = String(body.phone || '').replace(/\D/g, '').slice(0, 20);
    if (phone.length < 10) return NextResponse.json({ error: 'Informe um telefone válido.' }, { status: 400 });
    const supabase = getAdminClient();
    const { data, error } = await supabase.from('guests').select('id').eq('phone', phone).limit(1);
    if (error) return NextResponse.json({ error: 'Não foi possível verificar o telefone.' }, { status: 500 });

    const response = NextResponse.json({ ok: true, hasInvite: Boolean(data?.length) });
    if (data?.length) {
      const code = String(randomInt(100000, 1000000));
      const token = signPayload({ kind: 'guest-otp', phone, code, exp: Date.now() + 10 * 60 * 1000 });
      const text = encodeURIComponent(`Seu código de acesso ao convite de 15 anos da Rebeca é: ${code}`);
      response.cookies.set('guest_otp', token, { ...options, maxAge: 600 });
      return NextResponse.json({ ok: true, waUrl: `https://wa.me/55${phone}?text=${text}` }, { headers: response.headers });
    }
    return response;
  }

  if (body.action === 'verify-code') {
    const challenge = verifyPayload(request.cookies.get('guest_otp')?.value);
    const code = String(body.code || '').replace(/\D/g, '');
    if (!challenge || challenge.kind !== 'guest-otp' || code !== challenge.code) {
      return NextResponse.json({ error: 'Código inválido ou expirado.' }, { status: 401 });
    }
    const token = signPayload({ kind: 'guest-access', phone: challenge.phone, exp: Date.now() + 30 * 60 * 1000 });
    const response = NextResponse.json({ ok: true });
    response.cookies.set('guest_access', token, { ...options, maxAge: 1800 });
    response.cookies.set('guest_otp', '', { ...options, maxAge: 0 });
    return response;
  }

  return NextResponse.json({ error: 'Ação não suportada.' }, { status: 404 });
}

export async function GET(request) {
  const access = verifyPayload(request.cookies.get('guest_access')?.value);
  if (!access || access.kind !== 'guest-access') return NextResponse.json({ error: 'Acesso expirado.' }, { status: 401 });
  const { data, error } = await getAdminClient().from('guests')
    .select('id,name,category,confirmed,attendance_status,qr_code,family_group')
    .eq('phone', access.phone).order('name');
  if (error) return NextResponse.json({ error: 'Não foi possível carregar os convites.' }, { status: 500 });
  return NextResponse.json({ data: data || [] });
}
