-- DeckSnap Supabase Schema, RLS Policies, dan RPC Aktivasi Entitlement Atomik
-- Jalankan file ini di Supabase SQL Editor.
--
-- PENTING (cegah double-extend AI Style):
-- Sebelum memakai RPC ini, cek dulu apakah sudah ada trigger lama di tabel `payments`
-- dengan menjalankan query ini di SQL Editor:
--   select trigger_name, action_statement
--   from information_schema.triggers
--   where event_object_schema = 'public' and event_object_table = 'payments';
-- Jika ada trigger lama yang meng-update `user_entitlements` saat status menjadi 'paid',
-- nonaktifkan/drop trigger tersebut agar AI Style tidak bertambah 2 bulan.

-- 1. Tabel profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tabel payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  order_id text not null unique,
  product_key text not null check (product_key in ('templates', 'ai')),
  gross_amount integer not null check (gross_amount > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  snap_token text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_user_id_idx on public.payments (user_id);

-- 3. Tabel user_entitlements
create table if not exists public.user_entitlements (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  templates_unlocked boolean not null default false,
  ai_style_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.payments enable row level security;
alter table public.user_entitlements enable row level security;

-- profiles: user hanya boleh membaca dan memperbarui profil sendiri
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- payments: user hanya boleh membaca riwayat pembayaran sendiri
-- (insert/update hanya lewat backend service_role)
drop policy if exists "payments_select_own" on public.payments;
create policy "payments_select_own"
  on public.payments
  for select
  to authenticated
  using (auth.uid() = user_id);

-- user_entitlements: user hanya boleh membaca hak akses sendiri
-- (insert/update hanya lewat backend service_role / RPC)
drop policy if exists "entitlements_select_own" on public.user_entitlements;
create policy "entitlements_select_own"
  on public.user_entitlements
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 5. RPC atomik & idempoten: tandai payment paid sekaligus aktifkan entitlement
-- Berjalan dalam satu transaksi PostgreSQL sehingga:
-- - Webhook duplikat/paralel untuk order_id yang sama tidak akan dobel aktivasi.
-- - Jika upsert user_entitlements gagal, status payment ikut di-rollback.
create or replace function public.mark_payment_paid_and_grant_entitlement(
  p_order_id text,
  p_paid_at timestamptz default now()
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_product_key text;
  v_effective_paid_at timestamptz := coalesce(p_paid_at, now());
begin
  -- Transisi status secara atomik; hanya sukses sekali per order_id.
  update public.payments
  set
    status = 'paid',
    paid_at = coalesce(paid_at, v_effective_paid_at),
    updated_at = now()
  where order_id = p_order_id
    and status <> 'paid'
  returning user_id, product_key
  into v_user_id, v_product_key;

  -- Tidak ditemukan atau sudah pernah diproses sebagai paid (idempoten).
  if not found then
    return false;
  end if;

  if v_product_key = 'templates' then
    insert into public.user_entitlements (
      user_id,
      templates_unlocked,
      updated_at
    )
    values (
      v_user_id,
      true,
      now()
    )
    on conflict (user_id) do update
    set
      templates_unlocked = true,
      updated_at = now();
  elsif v_product_key = 'ai' then
    insert into public.user_entitlements (
      user_id,
      ai_style_expires_at,
      updated_at
    )
    values (
      v_user_id,
      v_effective_paid_at + interval '1 month',
      now()
    )
    on conflict (user_id) do update
    set
      ai_style_expires_at = greatest(
        coalesce(public.user_entitlements.ai_style_expires_at, v_effective_paid_at),
        v_effective_paid_at
      ) + interval '1 month',
      updated_at = now();
  else
    raise exception 'product_key tidak dikenal: %', v_product_key;
  end if;

  return true;
end;
$$;

-- Hanya backend service_role yang boleh memanggil RPC ini.
revoke all on function public.mark_payment_paid_and_grant_entitlement(text, timestamptz) from public, anon, authenticated;
grant execute on function public.mark_payment_paid_and_grant_entitlement(text, timestamptz) to service_role;
