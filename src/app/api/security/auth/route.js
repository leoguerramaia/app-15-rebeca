import { NextResponse } from 'next/server';
import { getAdminClient, hashPassword, signPayload, verifyPassword } from '@/lib/server-security';

const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 8 };

function jsonError(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return jsonError('Origem inválida.', 403);

  let body;
  try { body = await request.json(); } catch { return jsonError('Requisição inválida.'); }
  const action = body?.action;
  const supabase = getAdminClient();

  if (action === 'logout') {
    const response = NextResponse.json({ ok: true });
    response.cookies.set('app_session', '', { ...cookieOptions, maxAge: 0 });
    return response;
  }

  if (action === 'login') {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const role = body.role === 'portaria' ? 'portaria' : 'admin';
    if (!username || !password || password.length > 256) return jsonError('Credenciais inválidas.', 401);

    const { data: user, error } = await supabase.from('system_users')
      .select('id,name,username,phone,password,password_hash,role,status')
      .eq('username', username).eq('role', role).maybeSingle();
    if (error || !user) return jsonError('Credenciais incorretas ou utilizador não encontrado.', 401);

    const valid = user.password_hash
      ? verifyPassword(password, user.password_hash)
      : typeof user.password === 'string' && user.password.length === password.length &&
        Buffer.from(user.password).equals(Buffer.from(password));
    if (!valid) return jsonError('Credenciais incorretas ou utilizador não encontrado.', 401);
    if (user.status !== 'aprovado') return jsonError('O acesso ainda está pendente de aprovação.', 403);

    // Upgrade legacy clear-text credentials on first successful login.
    if (!user.password_hash) {
      const passwordHash = hashPassword(password);
      const { error: upgradeError } = await supabase.from('system_users')
        .update({ password_hash: passwordHash, password: null }).eq('id', user.id);
      if (upgradeError) return jsonError('Não foi possível atualizar a proteção da conta.', 500);
    }

    const session = signPayload({ userId: user.id, role: user.role, exp: Date.now() + cookieOptions.maxAge * 1000 });
    const response = NextResponse.json({ user: { id: user.id, name: user.name, username: user.username, role: user.role } });
    response.cookies.set('app_session', session, cookieOptions);
    return response;
  }

  if (action === 'register') {
    const name = String(body.name || '').trim().slice(0, 120);
    const phone = String(body.phone || '').replace(/\D/g, '').slice(0, 20);
    const password = String(body.password || '');
    const role = body.role === 'portaria' ? 'portaria' : 'admin';
    if (name.length < 2 || phone.length < 10 || password.length < 10 || password.length > 256) {
      return jsonError('Confira os dados. A senha precisa ter pelo menos 10 caracteres.');
    }
    const { error } = await supabase.from('system_users').insert({
      name, phone, username: phone, password: null, password_hash: hashPassword(password), role, status: 'pendente'
    });
    if (error) return jsonError('Não foi possível registrar. O telefone pode já estar cadastrado.', 409);
    return NextResponse.json({ ok: true });
  }

  if (action === 'forgot') {
    // Passwords are deliberately never returned. Password resets must be initiated by an administrator.
    return NextResponse.json({ ok: true, message: 'Peça ao administrador para redefinir a sua senha.' });
  }

  return jsonError('Ação não suportada.', 404);
}
