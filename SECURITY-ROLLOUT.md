# Rollout Seguro Do Supabase

Esta alteração substitui as consultas do navegador por rotas Next.js no servidor. A migration de RLS deve ser aplicada somente depois que a prévia estiver configurada e validada.

## Variáveis Necessárias Na Vercel

Configure em Preview e Production:

- `SUPABASE_SERVICE_ROLE_KEY`: chave secreta do projeto Supabase, somente no servidor. Não use o prefixo `NEXT_PUBLIC_`.
- `APP_SESSION_SECRET`: valor aleatório com pelo menos 32 caracteres. Guarde-o como segredo e não o envie em mensagens ou commits.

## Ordem De Publicação

1. Configure as duas variáveis no projeto Vercel.
2. Aguarde um build de prévia bem-sucedido nesta branch.
3. Valide login de administrador e portaria, painel, cadastro e edição de convidados, confirmação pública por link individual, cartão convite em vídeo e leitura do QR na portaria.
4. Integre as rotas seguras na branch principal e aguarde o deploy de Production ficar pronto. Isso evita deixar o site atual sem acesso às tabelas durante a troca.
5. Depois que Production estiver pronto, aplique a migration em `supabase/migrations/20261222010000_enable_private_guest_and_user_tables.sql`.
6. Confira no Supabase Security Advisor que RLS está ativo e que anon/authenticated não têm acesso às tabelas.

A migration bloqueia o acesso direto da chave pública às tabelas `guests` e `system_users`. As rotas de servidor continuam com acesso privado usando a chave de serviço. Não aplique a migration antes do deploy das rotas e da configuração das variáveis.

No primeiro login válido após a atualização, as senhas legadas são convertidas no servidor para scrypt e apagadas da coluna em texto puro. A recuperação de senha não devolve mais a senha atual; o administrador pode gerar uma senha temporária pelo painel.
