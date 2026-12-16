# Database — V2 (Supabase / PostgreSQL)

Terkait: [PRD](PRD.md) · [USER-FLOW](USER-FLOW.md)

## Baca dulu (penting)

Proyek ini **sudah punya** folder `supabase/`. SQL di bawah adalah **skema sasaran**, bukan untuk langsung ditempel ke database yang berisi data.

1. Fase 0: petakan tabel yang ada ke tabel sasaran (`docs/v2/AUDIT.md`).
2. Tulis migrasi **tambahan** saja. Jika nama tabel/kolom yang ada berbeda tapi maknanya sama, pertahankan nama lama dan sesuaikan RLS/fungsinya.
3. Dilarang `drop`, `truncate`, atau `supabase db reset` pada database produksi.
4. Cadangkan database sebelum migrasi produksi.

Status uji: SQL ini sudah dijalankan pada Postgres lokal (PGlite) dengan tiruan peran Supabase, termasuk tes akses antar pengguna. Belum diuji pada proyek Supabase Anda; bagian Storage (bawah) belum diuji sama sekali.

## Diagram relasi

```mermaid
erDiagram
  profiles ||--o{ invitations : memiliki
  profiles ||--o| vendors : mengelola
  vendors ||--o{ invitations : membuatkan
  themes ||--o{ invitations : dipakai
  packages ||--o{ themes : minimal
  packages ||--o{ orders : dibeli
  invitations ||--o{ invitation_events : punya
  invitations ||--o{ media : punya
  invitations ||--o{ guests : mengundang
  invitations ||--o{ wishes : menerima
  invitations ||--o{ gift_accounts : punya
  invitations ||--o{ orders : dibayar
  invitations ||--o{ invitation_revisions : riwayat
  invitations ||--o{ invitation_members : kolaborator
  invitations ||--o{ view_events : dibuka
  invitations ||--o{ checkins : hadir
  guests ||--o| rsvps : menjawab
  gift_accounts ||--o{ gift_confirmations : tujuan
```

## Aturan akses

| Data | Tamu (anon) | Pemilik / editor / vendor terkait | Admin |
|---|---|---|---|
| Tema terbit, paket | baca | baca | kelola |
| Undangan & turunannya | hanya lewat fungsi publik | kelola miliknya | semua |
| Daftar tamu | tidak bisa | kelola | semua |
| Order | tidak bisa | pembeli: buat & baca | verifikasi |

Akses tamu **hanya** lewat: `get_public_invitation`, `get_public_wishes`, `log_open`, `submit_rsvp`, `submit_wish`, `submit_gift_confirmation`.

## Bentuk `invitations.content`

Validasi dengan Zod di aplikasi; batasi ukuran 100 KB.

```json
{
  "couple": {
    "first":  { "nickname": "Laras", "fullName": "", "parents": "", "instagram": "" },
    "second": { "nickname": "Bima",  "fullName": "", "parents": "", "instagram": "" }
  },
  "quote": { "text": "", "source": "" },
  "story": [ { "date": "", "title": "", "body": "" } ],
  "dressCode": { "colors": [], "note": "" },
  "closing": { "text": "", "family": "" },
  "sections": { "story": true, "gallery": true, "gift": true, "wishes": true },
  "music": { "trackId": null }
}
```

Teks dari pengguna selalu dirender sebagai teks, tidak pernah sebagai HTML.

## Catatan penerapan

- Kode tamu 12 karakter acak; tautan `/{slug}/{kode}`.
- Harga order diisi trigger server. Klien tidak punya hak menulis kolom harga atau status.
- Aktivasi hanya lewat `verify_order` (atau webhook gateway memakai service role).
- Saat simpan editor: `update ... where id = ? and content_version = ?` lalu naikkan versi.
- Ucapan dibatasi di database; tambahkan juga pembatasan per IP di server untuk semua fungsi publik.
- Daftar lagu bawaan cukup berkas statis (`public/music/tracks.json`); lagu unggahan masuk `media` jenis `music`.
- Pembelian tema Luxury satuan (tertulis di halaman harga sekarang) **belum** ditangani skema ini.
- Halaman undangan di-cache per slug; data tamu jangan ikut ter-cache bersama.

## SQL

```sql
-- ============ 1. TABEL ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role text not null default 'customer' check (role in ('customer','vendor','admin')),
  created_at timestamptz not null default now()
);

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  logo_path text,
  custom_domain text unique,
  discount_percent smallint not null default 0 check (discount_percent between 0 and 60),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.packages (
  code text primary key check (code in ('basic','premium','eksklusif','luxury')),
  name text not null,
  rank smallint not null unique,
  price_idr integer not null check (price_idr >= 0),
  compare_price_idr integer,
  guest_link_limit integer,                 -- null = tanpa batas, 0 = tidak ada
  gallery_limit integer not null,
  features jsonb not null default '{}'::jsonb,
  is_active boolean not null default true
);

create table public.themes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  categories text[] not null default '{}',
  min_package text not null references public.packages(code),
  status text not null default 'draft' check (status in ('draft','review','published','retired')),
  manifest jsonb not null default '{}'::jsonb,   -- aset, palet, varian, gerak
  sort_order integer not null default 0,
  released_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  vendor_id uuid references public.vendors(id) on delete set null,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 60),
  theme_id uuid not null references public.themes(id),
  theme_variant text not null default 'default',
  package_code text references public.packages(code),
  status text not null default 'trial'
    check (status in ('draft','trial','active','expired','archived')),
  trial_ends_at timestamptz not null default now() + interval '3 days',
  published_at timestamptz,
  content jsonb not null default '{}'::jsonb,
  content_version integer not null default 1,
  settings jsonb not null default '{}'::jsonb,
  locale text not null default 'id' check (locale in ('id','en')),
  timezone text not null default 'Asia/Jakarta',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index on public.invitations (owner_id);
create index on public.invitations (vendor_id);

create table public.invitation_members (
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('editor','usher')),
  primary key (invitation_id, user_id)
);

create table public.invitation_revisions (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  version integer not null,
  content jsonb not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (invitation_id, version)
);

create table public.invitation_events (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  venue_name text not null default '',
  address text not null default '',
  maps_url text check (maps_url is null or maps_url ~ '^https://'),
  livestream_url text check (livestream_url is null or livestream_url ~ '^https://'),
  sort_order integer not null default 0
);
create index on public.invitation_events (invitation_id, sort_order);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  kind text not null
    check (kind in ('cover','groom','bride','gallery','video','music','qris','background')),
  path text not null,
  width integer,
  height integer,
  bytes integer,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index on public.media (invitation_id, kind, sort_order);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  code text not null default substr(replace(gen_random_uuid()::text,'-',''),1,12),
  name text not null check (length(name) between 1 and 120),
  group_name text,
  phone text,
  max_pax smallint not null default 2 check (max_pax between 1 and 20),
  is_vip boolean not null default false,
  table_no text,
  sent_at timestamptz,
  first_opened_at timestamptz,
  last_opened_at timestamptz,
  open_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (invitation_id, code),
  unique (invitation_id, id)
);

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id uuid not null unique,
  status text not null check (status in ('yes','no','maybe')),
  pax smallint not null default 0 check (pax between 0 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (invitation_id, guest_id)
    references public.guests(invitation_id, id) on delete cascade
);
create index on public.rsvps (invitation_id);

create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id uuid,
  name text not null check (length(name) between 1 and 80),
  message text not null check (length(message) between 1 and 500),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (invitation_id, guest_id)
    references public.guests(invitation_id, id) on delete set null (guest_id)
);
create index on public.wishes (invitation_id, created_at desc);

create table public.gift_accounts (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  kind text not null check (kind in ('bank','ewallet','qris','address')),
  provider text not null default '',
  account_number text,
  account_name text,
  qris_path text,
  sort_order integer not null default 0,
  unique (invitation_id, id)
);

create table public.gift_confirmations (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id uuid,
  gift_account_id uuid,
  amount_idr integer check (amount_idr is null or amount_idr > 0),
  message text check (message is null or length(message) <= 300),
  created_at timestamptz not null default now(),
  foreign key (invitation_id, guest_id)
    references public.guests(invitation_id, id) on delete set null (guest_id),
  foreign key (invitation_id, gift_account_id)
    references public.gift_accounts(invitation_id, id) on delete set null (gift_account_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  package_code text not null references public.packages(code),
  amount_idr integer not null default 0,
  admin_fee_idr integer not null default 0,
  method text not null default 'manual_transfer' check (method in ('manual_transfer','gateway')),
  status text not null default 'pending'
    check (status in ('pending','waiting_verification','paid','rejected','expired','refunded')),
  proof_path text,
  gateway_ref text unique,
  paid_at timestamptz,
  verified_by uuid references public.profiles(id),
  reject_reason text,
  created_at timestamptz not null default now()
);
create index on public.orders (buyer_id);
create index on public.orders (status, created_at);

create table public.view_events (
  id bigint generated always as identity primary key,
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id uuid,
  occurred_at timestamptz not null default now()
);
create index on public.view_events (invitation_id, occurred_at);

-- Rilis 3 (buku tamu)
create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id uuid,
  name text not null,
  pax smallint not null default 1 check (pax between 1 and 50),
  note text,
  client_uuid uuid not null unique,          -- idempoten untuk sinkron offline
  checked_in_by uuid references public.profiles(id),
  checked_in_at timestamptz not null default now(),
  foreign key (invitation_id, guest_id)
    references public.guests(invitation_id, id) on delete set null (guest_id)
);
create unique index on public.checkins (invitation_id, guest_id) where guest_id is not null;

-- ============ 2. FUNGSI BANTU ============
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin');
$$;

create function public.can_manage_invitation(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin()
      or exists (select 1 from public.invitations i
                 where i.id = p_id and i.owner_id = auth.uid())
      or exists (select 1 from public.invitation_members m
                 where m.invitation_id = p_id and m.user_id = auth.uid() and m.role = 'editor')
      or exists (select 1 from public.invitations i
                 join public.vendors v on v.id = i.vendor_id
                 where i.id = p_id and v.owner_id = auth.uid() and v.is_active);
$$;

create function public.is_usher(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.invitation_members m
                 where m.invitation_id = p_id and m.user_id = auth.uid() and m.role = 'usher');
$$;

-- ============ 3. TRIGGER ============
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger invitations_touch before update on public.invitations
  for each row execute function public.touch_updated_at();

create function public.check_invitation_theme() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t public.themes; v_rank smallint; v_min smallint;
begin
  select * into t from public.themes where id = new.theme_id;
  if (tg_op = 'INSERT' or new.theme_id is distinct from old.theme_id)
     and t.status <> 'published' and not public.is_admin() then
    raise exception 'THEME_NOT_PUBLISHED';
  end if;
  if new.status = 'active' then
    select rank into v_rank from public.packages where code = new.package_code;
    select rank into v_min  from public.packages where code = t.min_package;
    if v_rank is null or v_rank < v_min then
      raise exception 'THEME_NEEDS_HIGHER_PACKAGE';
    end if;
  end if;
  return new;
end $$;
create trigger invitations_theme_check before insert or update on public.invitations
  for each row execute function public.check_invitation_theme();

create function public.enforce_guest_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_pkg text; v_limit integer;
begin
  select package_code into v_pkg from public.invitations
   where id = new.invitation_id for update;      -- cegah balapan
  if v_pkg is null then v_limit := 100;          -- masa coba
  else select guest_link_limit into v_limit from public.packages where code = v_pkg;
  end if;
  if v_limit is not null
     and (select count(*) from public.guests where invitation_id = new.invitation_id) >= v_limit then
    raise exception 'GUEST_LIMIT_REACHED';
  end if;
  return new;
end $$;
create trigger guests_limit before insert on public.guests
  for each row execute function public.enforce_guest_limit();

create function public.enforce_gallery_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_pkg text; v_limit integer;
begin
  if new.kind <> 'gallery' then return new; end if;
  select package_code into v_pkg from public.invitations
   where id = new.invitation_id for update;
  if v_pkg is null then v_limit := 20;
  else select gallery_limit into v_limit from public.packages where code = v_pkg;
  end if;
  if (select count(*) from public.media
       where invitation_id = new.invitation_id and kind = 'gallery') >= v_limit then
    raise exception 'GALLERY_LIMIT_REACHED';
  end if;
  return new;
end $$;
create trigger media_gallery_limit before insert on public.media
  for each row execute function public.enforce_gallery_limit();

-- Harga selalu dihitung server, tidak pernah dipercaya dari klien
create function public.price_order() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_manage_invitation(new.invitation_id) then
    raise exception 'FORBIDDEN';
  end if;
  select price_idr into new.amount_idr from public.packages
   where code = new.package_code and is_active;
  if new.amount_idr is null then raise exception 'PACKAGE_UNAVAILABLE'; end if;
  new.admin_fee_idr := case when new.method = 'gateway' then 5500 else 0 end;
  new.status := 'pending';
  return new;
end $$;
create trigger orders_price before insert on public.orders
  for each row execute function public.price_order();

-- ============ 4. RPC PUBLIK (satu-satunya pintu untuk tamu) ============
create function public.live_invitation_id(p_slug text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.invitations
   where slug = p_slug and deleted_at is null and published_at is not null
     and (status = 'active' or (status = 'trial' and trial_ends_at > now()));
$$;

create function public.get_public_invitation(p_slug text, p_code text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_id uuid := public.live_invitation_id(p_slug); result jsonb;
begin
  if v_id is null then return null; end if;
  select jsonb_build_object(
    'slug', i.slug, 'locale', i.locale, 'timezone', i.timezone,
    'is_trial', i.status = 'trial',
    'content', i.content, 'settings', i.settings,
    'theme', jsonb_build_object('slug', t.slug, 'variant', i.theme_variant, 'manifest', t.manifest),
    'events', coalesce((select jsonb_agg(to_jsonb(e) - 'invitation_id' order by e.sort_order)
                        from public.invitation_events e where e.invitation_id = i.id), '[]'),
    'media', coalesce((select jsonb_agg(jsonb_build_object('kind', m.kind, 'path', m.path,
                        'width', m.width, 'height', m.height, 'alt', m.alt) order by m.sort_order)
                        from public.media m where m.invitation_id = i.id), '[]'),
    'gifts', coalesce((select jsonb_agg(to_jsonb(g) - 'invitation_id' order by g.sort_order)
                        from public.gift_accounts g where g.invitation_id = i.id), '[]'),
    'guest', (select jsonb_build_object('name', g.name, 'max_pax', g.max_pax,
                       'rsvp', (select r.status from public.rsvps r where r.guest_id = g.id))
                from public.guests g where g.invitation_id = i.id and g.code = p_code)
  ) into result
  from public.invitations i join public.themes t on t.id = i.theme_id
  where i.id = v_id;
  return result;
end $$;

create function public.get_public_wishes(p_slug text, p_before timestamptz default null)
returns table (name text, message text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select w.name, w.message, w.created_at from public.wishes w
   where w.invitation_id = public.live_invitation_id(p_slug) and not w.is_hidden
     and (p_before is null or w.created_at < p_before)
   order by w.created_at desc limit 20;
$$;

create function public.log_open(p_slug text, p_code text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.live_invitation_id(p_slug); v_guest uuid;
begin
  if v_id is null then return; end if;
  update public.guests
     set open_count = open_count + 1, last_opened_at = now(),
         first_opened_at = coalesce(first_opened_at, now())
   where invitation_id = v_id and code = p_code
   returning id into v_guest;
  insert into public.view_events (invitation_id, guest_id) values (v_id, v_guest);
end $$;

create function public.submit_rsvp(p_slug text, p_code text, p_status text, p_pax smallint)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.live_invitation_id(p_slug); g public.guests;
begin
  select * into g from public.guests where invitation_id = v_id and code = p_code;
  if g.id is null then raise exception 'GUEST_NOT_FOUND'; end if;
  if p_status = 'yes' and (p_pax is null or p_pax < 1 or p_pax > g.max_pax) then
    raise exception 'PAX_OUT_OF_RANGE';
  end if;
  insert into public.rsvps (invitation_id, guest_id, status, pax)
  values (v_id, g.id, p_status, case when p_status = 'yes' then p_pax else 0 end)
  on conflict (guest_id) do update
    set status = excluded.status, pax = excluded.pax, updated_at = now();
end $$;

create function public.submit_wish(p_slug text, p_code text, p_name text, p_message text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.live_invitation_id(p_slug); v_guest uuid;
begin
  if v_id is null then raise exception 'INVITATION_NOT_FOUND'; end if;
  select id into v_guest from public.guests where invitation_id = v_id and code = p_code;
  if (select count(*) from public.wishes
       where invitation_id = v_id and created_at > now() - interval '1 minute') >= 10
     or (v_guest is not null and (select count(*) from public.wishes
       where guest_id = v_guest and created_at > now() - interval '1 hour') >= 3) then
    raise exception 'RATE_LIMITED';
  end if;
  insert into public.wishes (invitation_id, guest_id, name, message)
  values (v_id, v_guest, btrim(p_name), btrim(p_message));
end $$;

create function public.submit_gift_confirmation(
  p_slug text, p_code text, p_account uuid, p_amount integer, p_message text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.live_invitation_id(p_slug); v_guest uuid;
begin
  if v_id is null then raise exception 'INVITATION_NOT_FOUND'; end if;
  if (select count(*) from public.gift_confirmations
       where invitation_id = v_id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'RATE_LIMITED';
  end if;
  select id into v_guest from public.guests where invitation_id = v_id and code = p_code;
  insert into public.gift_confirmations (invitation_id, guest_id, gift_account_id, amount_idr, message)
  values (v_id, v_guest, p_account, p_amount, nullif(btrim(p_message), ''));
end $$;

-- ============ 5. RPC PEMBAYARAN ============
create function public.submit_payment_proof(p_order uuid, p_path text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set proof_path = p_path, status = 'waiting_verification'
   where id = p_order and buyer_id = auth.uid() and status in ('pending','rejected');
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
end $$;

create function public.verify_order(p_order uuid, p_approve boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  select * into o from public.orders where id = p_order for update;
  if o.id is null or o.status <> 'waiting_verification' then
    raise exception 'ORDER_NOT_VERIFIABLE';
  end if;
  if p_approve then
    update public.invitations
       set package_code = o.package_code, status = 'active'
     where id = o.invitation_id;
    update public.orders set status = 'paid', paid_at = now(), verified_by = auth.uid()
     where id = o.id;
  else
    update public.orders set status = 'rejected', verified_by = auth.uid(), reject_reason = p_reason
     where id = o.id;
  end if;
end $$;

create function public.publish_invitation(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_manage_invitation(p_id) then raise exception 'FORBIDDEN'; end if;
  if not exists (select 1 from public.invitation_events where invitation_id = p_id) then
    raise exception 'EVENT_REQUIRED';
  end if;
  update public.invitations set published_at = coalesce(published_at, now()) where id = p_id;
end $$;

-- ============ 6. RLS ============
alter table public.profiles             enable row level security;
alter table public.vendors              enable row level security;
alter table public.packages             enable row level security;
alter table public.themes               enable row level security;
alter table public.invitations          enable row level security;
alter table public.invitation_members   enable row level security;
alter table public.invitation_revisions enable row level security;
alter table public.invitation_events    enable row level security;
alter table public.media                enable row level security;
alter table public.guests               enable row level security;
alter table public.rsvps                enable row level security;
alter table public.wishes               enable row level security;
alter table public.gift_accounts        enable row level security;
alter table public.gift_confirmations   enable row level security;
alter table public.orders               enable row level security;
alter table public.view_events          enable row level security;
alter table public.checkins             enable row level security;

create policy profiles_read on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

create policy vendors_read on public.vendors for select
  using (owner_id = auth.uid() or public.is_admin());
create policy vendors_admin on public.vendors for all
  using (public.is_admin()) with check (public.is_admin());

create policy packages_read on public.packages for select
  using (is_active or public.is_admin());
create policy packages_admin on public.packages for all
  using (public.is_admin()) with check (public.is_admin());

create policy themes_read on public.themes for select
  using (status = 'published' or public.is_admin());
create policy themes_admin on public.themes for all
  using (public.is_admin()) with check (public.is_admin());

-- owner_id dicek langsung agar INSERT ... RETURNING lolos
create policy invitations_read on public.invitations for select
  using (owner_id = auth.uid() or public.can_manage_invitation(id));
create policy invitations_insert on public.invitations for insert
  with check (owner_id = auth.uid()
    and (vendor_id is null or exists (select 1 from public.vendors v
          where v.id = vendor_id and v.owner_id = auth.uid() and v.is_active)));
create policy invitations_update on public.invitations for update
  using (public.can_manage_invitation(id)) with check (public.can_manage_invitation(id));

create policy members_read on public.invitation_members for select
  using (user_id = auth.uid() or public.can_manage_invitation(invitation_id));
create policy members_write on public.invitation_members for all
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));

create policy revisions_all on public.invitation_revisions for all
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));
create policy events_all on public.invitation_events for all
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));
create policy media_all on public.media for all
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));
create policy guests_all on public.guests for all
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));
create policy guests_usher_read on public.guests for select
  using (public.is_usher(invitation_id));
create policy gifts_all on public.gift_accounts for all
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));

create policy rsvps_read on public.rsvps for select
  using (public.can_manage_invitation(invitation_id));
create policy wishes_read on public.wishes for select
  using (public.can_manage_invitation(invitation_id));
create policy wishes_moderate on public.wishes for update
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));
create policy wishes_delete on public.wishes for delete
  using (public.can_manage_invitation(invitation_id));
create policy giftconf_read on public.gift_confirmations for select
  using (public.can_manage_invitation(invitation_id));
create policy views_read on public.view_events for select
  using (public.can_manage_invitation(invitation_id));

create policy orders_read on public.orders for select
  using (buyer_id = auth.uid() or public.is_admin());
create policy orders_insert on public.orders for insert
  with check (buyer_id = auth.uid());

create policy checkins_read on public.checkins for select
  using (public.can_manage_invitation(invitation_id) or public.is_usher(invitation_id));
create policy checkins_insert on public.checkins for insert
  with check ((public.can_manage_invitation(invitation_id) or public.is_usher(invitation_id))
              and checked_in_by = auth.uid());

-- ============ 7. HAK KOLOM & FUNGSI ============
-- Supabase memberi hak penuh secara bawaan, jadi cabut dulu yang sensitif.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

revoke insert, update, delete on public.invitations from anon, authenticated;
grant insert (owner_id, vendor_id, slug, theme_id, theme_variant, content, settings, locale, timezone)
  on public.invitations to authenticated;
grant update (slug, theme_id, theme_variant, content, content_version, settings, locale, timezone, deleted_at)
  on public.invitations to authenticated;

revoke insert, update, delete on public.orders from anon, authenticated;
grant insert (invitation_id, buyer_id, package_code, method) on public.orders to authenticated;

revoke execute on function
  public.submit_payment_proof(uuid,text), public.verify_order(uuid,boolean,text),
  public.publish_invitation(uuid)
  from public, anon;
grant execute on function
  public.submit_payment_proof(uuid,text), public.verify_order(uuid,boolean,text),
  public.publish_invitation(uuid)
  to authenticated;

-- ============ 8. SEED PAKET (samakan dengan halaman harga) ============
insert into public.packages (code,name,rank,price_idr,compare_price_idr,guest_link_limit,gallery_limit) values
  ('basic','Basic',1,50000,75000,0,2),
  ('premium','Premium',2,110000,160000,100,10),
  ('eksklusif','Eksklusif',3,180000,250000,null,20),
  ('luxury','Luxury',4,280000,350000,null,20);
```

## Storage (belum diuji)

Struktur: `invitation-media/{invitation_id}/…` (publik), `payment-proofs/{user_id}/…` (privat).

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('invitation-media','invitation-media', true, 5242880,
  array['image/webp','image/jpeg','image/png','audio/mpeg','video/mp4']),
 ('payment-proofs','payment-proofs', false, 3145728,
  array['image/webp','image/jpeg','image/png','application/pdf']);

create policy media_manage on storage.objects for all to authenticated
  using (bucket_id = 'invitation-media'
         and public.can_manage_invitation(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'invitation-media'
         and public.can_manage_invitation(((storage.foldername(name))[1])::uuid));

create policy proof_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'payment-proofs'
         and (storage.foldername(name))[1] = auth.uid()::text);

create policy proof_read on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
```

## Tes RLS wajib (buat di `tests/`)

- anon tidak bisa `select` dari `guests`, `invitations`, `orders`.
- Pengguna B tidak bisa melihat atau mengubah milik A.
- Pengguna tidak bisa mengubah `status`, `package_code`, `role`, atau `amount_idr`.
- Undangan belum terbit atau masa coba habis mengembalikan `null`.
- Kode tamu salah tidak membocorkan data tamu.
- Batas tamu dan galeri sesuai paket.
