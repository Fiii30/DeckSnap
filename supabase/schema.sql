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
  free_decks_used integer not null default 0 check (free_decks_used >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Pastikan kolom free_decks_used tersedia untuk tabel lama.
alter table public.user_entitlements
  add column if not exists free_decks_used integer not null default 0;

-- 3b. Tabel decks (draft & deck selesai)
create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  template_key text not null default 'tcg' check (template_key in ('tcg', 'fotocard', 'jqka', 'trivia')),
  status text not null default 'draft' check (status in ('draft', 'selesai')),
  cards jsonb not null default '[]'::jsonb,
  edit_states jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Pastikan semua kolom tersedia jika tabel decks lama sudah ada sebelumnya.
alter table public.decks
  add column if not exists title text not null default 'Untitled Deck',
  add column if not exists template_key text not null default 'tcg',
  add column if not exists status text not null default 'draft',
  add column if not exists cards jsonb not null default '[]'::jsonb,
  add column if not exists edit_states jsonb not null default '{}'::jsonb,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists decks_user_id_updated_at_idx
  on public.decks (user_id, updated_at desc);

-- 4. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.payments enable row level security;
alter table public.user_entitlements enable row level security;
alter table public.decks enable row level security;

-- profiles: user hanya boleh membaca, membuat, dan memperbarui profil sendiri
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- decks: user hanya boleh mengelola deck miliknya sendiri
drop policy if exists "decks_select_own" on public.decks;
create policy "decks_select_own"
  on public.decks
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "decks_insert_own" on public.decks;
create policy "decks_insert_own"
  on public.decks
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "decks_update_own" on public.decks;
create policy "decks_update_own"
  on public.decks
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "decks_delete_own" on public.decks;
create policy "decks_delete_own"
  on public.decks
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Trigger otomatis buat profiles & user_entitlements saat user baru daftar / login ulang
-- (sehingga saat akun dihapus manual dari Supabase lalu login lagi, kuota otomatis reset ke 0)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.user_entitlements (user_id, free_decks_used)
  values (new.id, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4b. Supabase Storage bucket untuk foto kartu
insert into storage.buckets (id, name, public)
values ('card-images', 'card-images', true)
on conflict (id) do nothing;

drop policy if exists "card_images_public_read" on storage.objects;
create policy "card_images_public_read"
  on storage.objects
  for select
  using (bucket_id = 'card-images');

drop policy if exists "card_images_user_insert" on storage.objects;
create policy "card_images_user_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'card-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "card_images_user_update" on storage.objects;
create policy "card_images_user_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'card-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'card-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "card_images_user_delete" on storage.objects;
create policy "card_images_user_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'card-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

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

-- 6. RPC atomik: tandai deck selesai & hitung kuota deck gratis (maks. 2)
-- Jika user sudah premium atau deck sudah pernah selesai, kuota tidak bertambah.
create or replace function public.complete_deck_download(
  p_deck_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_deck_status text;
  v_templates_unlocked boolean := false;
  v_ai_expires_at timestamptz;
  v_free_decks_used integer := 0;
  v_is_premium boolean := false;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select status
  into v_deck_status
  from public.decks
  where id = p_deck_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'DECK_NOT_FOUND';
  end if;

  -- Pastikan baris entitlement tersedia untuk user ini.
  insert into public.user_entitlements (user_id, free_decks_used)
  values (v_user_id, 0)
  on conflict (user_id) do nothing;

  select templates_unlocked, ai_style_expires_at, free_decks_used
  into v_templates_unlocked, v_ai_expires_at, v_free_decks_used
  from public.user_entitlements
  where user_id = v_user_id
  for update;

  -- Unduh ulang deck yang sudah selesai tidak mengurangi kuota.
  if v_deck_status = 'selesai' then
    return jsonb_build_object(
      'status', 'selesai',
      'free_decks_used', v_free_decks_used
    );
  end if;

  v_is_premium :=
    coalesce(v_templates_unlocked, false)
    or (v_ai_expires_at is not null and v_ai_expires_at > now());

  if not v_is_premium then
    if v_free_decks_used >= 2 then
      raise exception 'FREE_QUOTA_EXCEEDED';
    end if;

    v_free_decks_used := v_free_decks_used + 1;

    update public.user_entitlements
    set
      free_decks_used = v_free_decks_used,
      updated_at = now()
    where user_id = v_user_id;
  end if;

  update public.decks
  set
    status = 'selesai',
    updated_at = now()
  where id = p_deck_id
    and user_id = v_user_id;

  return jsonb_build_object(
    'status', 'selesai',
    'free_decks_used', v_free_decks_used
  );
end;
$$;

revoke all on function public.complete_deck_download(uuid) from public, anon;
grant execute on function public.complete_deck_download(uuid) to authenticated;

-- Refresh schema cache PostgREST agar kolom & RPC baru langsung dikenali.
notify pgrst, 'reload schema';
