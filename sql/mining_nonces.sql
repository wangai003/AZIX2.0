-- Supabase SQL migration for mining_nonces table
create table if not exists public.mining_nonces (
  id uuid primary key default gen_random_uuid(),
  user_address text not null,
  nonce integer not null,
  timestamp bigint not null,
  amount text not null,
  signature text not null,
  issued_by text,
  created_at bigint default extract(epoch from now())::bigint
);

create index if not exists idx_mining_user_nonce on public.mining_nonces (user_address, nonce desc);
