# 04 — Struktur Folder & Database

## 1. Struktur proyek
```
undangan-digital/
├─ CLAUDE.md
├─ docs/                      # dokumen ini
├─ public/
│  ├─ fonts/                  # font self-host
│  └─ themes/{slug}/          # aset tema (webp/avif/lottie/webm)
├─ src/
│  ├─ app/
│  │  ├─ (marketing)/         # beranda, /design (katalog), /pricelist
│  │  │  └─ design/coba/[slug]/page.tsx   # demo tema "Coba langsung"
│  │  ├─ (auth)/login, register
│  │  ├─ (dashboard)/configuration/[inv]/ # dasbor, tampilan, tamu, pengaturan, ekstra
│  │  │  ├─ page.tsx          # Dasbor
│  │  │  ├─ appearance/       # Tampilan: tema, warna, font, musik
│  │  │  ├─ content/          # form per section
│  │  │  ├─ guests/           # Tamu
│  │  │  ├─ settings/         # Pengaturan: slug, domain, bahasa, privasi
│  │  │  └─ extras/           # buku tamu, kamera, reveal date
│  │  ├─ (admin)/admin/       # super admin: tema, paket, user, pembayaran
│  │  ├─ [slug]/page.tsx              # undangan umum
│  │  ├─ [slug]/[guestCode]/page.tsx  # undangan personal
│  │  ├─ api/ (rsvp, wishes, upload, webhooks/midtrans, og)
│  │  └─ layout.tsx
│  ├─ themes/
│  │  ├─ _core/               # ThemeRenderer, kontrak, hook animasi, registry
│  │  ├─ _shared/             # section generik (RSVP, Wishes, Gift, Map, Countdown)
│  │  ├─ glass-wonder/
│  │  │   ├─ manifest.ts
│  │  │   ├─ tokens.ts
│  │  │   ├─ sections/ (Cover.tsx, Hero.tsx, Couple.tsx, ...)
│  │  │   └─ assets.ts
│  │  ├─ javanese-3d/  burgundy-vintage/  isometric-village/ ...
│  │  └─ registry.ts          # daftar semua tema
│  ├─ components/ (ui/, editor/, dashboard/, marketing/)
│  ├─ features/ (invitations, guests, rsvp, wishes, gifts, payments, themes)
│  ├─ lib/ (supabase, db, auth, zod-schemas, utils, i18n, ics, qr)
│  ├─ hooks/  stores/  types/  styles/
│  └─ middleware.ts
├─ supabase/ (migrations/, seed.dev.sql, seed.prod.sql)
├─ tests/ (unit/, e2e/)
├─ .env.example  package.json  tsconfig.json  tailwind.config.ts
```

## 2. Kontrak tema (`themes/_core/contract.ts`)
```ts
export type SectionKey =
  | 'cover' | 'hero' | 'quote' | 'couple' | 'countdown' | 'events'
  | 'location' | 'story' | 'gallery' | 'video' | 'livestream'
  | 'rsvp' | 'wishes' | 'gift' | 'dresscode' | 'closing';

export interface ThemeManifest {
  slug: string; name: string; description: string;
  category: ('adat'|'islami'|'floral'|'minimalis'|'luxury'|'vintage'|'game'|'korean'|'rustic'|'modern')[];
  tier: 'basic'|'premium'|'eksklusif'|'luxury';
  badges?: ('baru'|'populer'|'3d')[];
  palette: string[];                // warna dominan untuk filter
  supports: SectionKey[];
  defaultTokens: ThemeTokens;
  previewImage: string; demoVideo?: string;
  opening: 'door'|'envelope'|'curtain'|'book'|'gate'|'scroll'|'character-select'|'fade';
}
export interface ThemeTokens {
  colors: Record<'bg'|'surface'|'primary'|'accent'|'text'|'muted', string>;
  fonts: { display: string; body: string; script?: string };
  radius: string; motion: { intensity: 'low'|'medium'|'high'; ease: string };
}
export interface SectionProps<T = unknown> {
  data: T; invitation: InvitationDTO; guest?: GuestDTO;
  tokens: ThemeTokens; isPreview: boolean; lang: 'id'|'en';
}
export type ThemeSections = Partial<Record<SectionKey, React.ComponentType<SectionProps<any>>>>;
```
Aturan: bila tema tidak punya komponen untuk section tertentu, `ThemeRenderer` memakai versi generik dari `_shared` yang dibungkus token tema → **ganti tema tidak pernah merusak**.

## 3. Skema database (PostgreSQL / Supabase)
```sql
create type plan_tier as enum ('trial','basic','premium','eksklusif','luxury');
create type user_role as enum ('super_admin','reseller','client');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text, phone text, role user_role not null default 'client',
  reseller_id uuid references profiles(id), created_at timestamptz default now()
);

create table themes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, name text not null,
  category text[] not null, tier plan_tier not null default 'basic',
  badges text[] default '{}', palette text[] default '{}',
  preview_image text, is_published boolean default false, sort_order int default 0
);

create table invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id),
  slug text unique not null,                      -- sinta-rama
  theme_slug text not null,
  plan plan_tier not null default 'trial',
  status text not null default 'draft',           -- draft|trial|active|expired
  trial_ends_at timestamptz, activated_at timestamptz,
  lang text default 'id',
  content jsonb not null default '{}',            -- semua data section (lihat 05)
  design jsonb not null default '{}',             -- override warna/font/background
  section_order text[] not null default '{}',
  section_visible jsonb default '{}',
  music jsonb default '{}',
  custom_domain text unique,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table guest_groups (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references invitations on delete cascade,
  name text not null,                              -- Keluarga, Teman Kantor, VIP
  content_override jsonb default '{}'              -- versi undangan per kelompok
);

create table guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references invitations on delete cascade,
  group_id uuid references guest_groups,
  name text not null,                              -- "Bapak Budi Santoso & Partner"
  salutation text,                                 -- Bapak/Ibu/Saudara/i
  phone text, email text,
  code text not null,                              -- 8 char acak / slug nama (luxury)
  pax_limit int default 2,
  opened_at timestamptz, open_count int default 0,
  rsvp_status text default 'pending',              -- pending|hadir|tidak|ragu
  rsvp_pax int, rsvp_note text, rsvp_at timestamptz,
  checked_in_at timestamptz, selfie_url text, table_no text, meal_choice text,
  unique (invitation_id, code)
);
create index on guests (invitation_id, name);

create table wishes (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references invitations on delete cascade,
  guest_id uuid references guests, name text not null,
  message text not null check (char_length(message) <= 500),
  is_approved boolean default true, created_at timestamptz default now()
);

create table gifts (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references invitations on delete cascade,
  guest_id uuid references guests, name text, amount numeric,
  method text, note text, created_at timestamptz default now()
);

create table media (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references invitations on delete cascade,
  kind text not null,              -- photo|video|audio|bg
  section text, url text not null, width int, height int, sort_order int default 0
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references invitations, user_id uuid references profiles,
  plan plan_tier, amount numeric, admin_fee numeric default 0,
  status text default 'pending', provider text, provider_ref text,
  paid_at timestamptz, created_at timestamptz default now()
);

create table invitation_views (
  id bigserial primary key, invitation_id uuid, guest_id uuid,
  ua text, created_at timestamptz default now()
);
```

### RLS ringkas
- `invitations`: owner/reseller induknya & super_admin boleh CRUD; publik hanya `select` kolom aman via **view/RPC** `public_invitation(slug)`.
- `guests`: hanya pemilik undangan. Tamu mengakses datanya sendiri lewat **RPC** dengan `code` (bukan select langsung).
- `wishes`: publik `insert` (rate-limited) & `select` yang `is_approved`.
- `storage`: folder `invitations/{id}/` hanya bisa ditulis pemilik.

## 4. Struktur JSON `content` (ringkas)
```json
{
  "couple": { "groom": {"name":"Rama","full":"Rama Aditya, S.T.","father":"...","mother":"...","photo":"...","instagram":"..."},
              "bride": {"name":"Sinta", ...} },
  "events": [ {"key":"akad","title":"Akad Nikah","date":"2027-06-12","start":"08:00","end":"10:00","tz":"WIB",
               "venue":"Masjid ...","address":"...","mapUrl":"...","lat":-6.9,"lng":107.6},
              {"key":"resepsi", ...} ],
  "quote": {"text":"...","source":"QS. Ar-Rum: 21"},
  "story": [ {"date":"2019","title":"Pertemuan","text":"...","photo":"..."} ],
  "gallery": ["url1","url2"],
  "gift": { "banks":[{"bank":"BCA","number":"...","holder":"..."}], "address":"..." },
  "closing": {"text":"...","family":"Keluarga Besar ..."}
}
```
