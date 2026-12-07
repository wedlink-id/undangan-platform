-- ============================================================================
-- 06 — Order pembayaran manual + bukti transfer (Fase 8A)
-- Memperluas tabel `orders` dari migrasi 01 dan menambah `payment_proofs`.
-- Alur: pending → pending_review (pemilik unggah bukti) → approved/rejected (admin).
-- ============================================================================

-- --- Kolom tambahan pada orders --------------------------------------------
alter table public.orders
  add column kind text not null default 'baru' check (kind in ('baru', 'upgrade')),
  add column previous_plan public.plan_tier,
  add column base_amount numeric(12, 2) not null default 0 check (base_amount >= 0),
  add column credit_amount numeric(12, 2) not null default 0 check (credit_amount >= 0),
  add column note text,
  add column review_note text,
  add column reviewed_by uuid references public.profiles (id) on delete set null,
  add column reviewed_at timestamptz;

comment on column public.orders.amount is
  'Total transfer = base_amount - credit_amount + admin_fee (dihitung di server).';
comment on column public.orders.credit_amount is
  'Nilai paket lama yang diperhitungkan saat naik paket (upgrade).';

-- Status manual + status provider otomatis (Midtrans, Fase 8B).
alter table public.orders drop constraint orders_status_check;
alter table public.orders
  add constraint orders_status_check check (
    status in (
      'pending',
      'pending_review',
      'approved',
      'rejected',
      'cancelled',
      'paid',
      'failed',
      'expired',
      'refunded'
    )
  );

-- Hanya satu order terbuka per undangan (mencegah dobel tagihan).
create unique index orders_one_open_per_invitation
  on public.orders (invitation_id)
  where status in ('pending', 'pending_review');

-- --- payment_proofs --------------------------------------------------------
create table public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  file_url text not null,
  mime text not null check (mime in ('image/jpeg', 'image/png', 'application/pdf')),
  size int not null check (size > 0 and size <= 5242880),
  uploaded_by uuid references public.profiles (id) on delete set null,
  uploaded_at timestamptz not null default now()
);

create index payment_proofs_order_idx
  on public.payment_proofs (order_id, uploaded_at desc);

alter table public.payment_proofs enable row level security;

create policy payment_proofs_select_owner_or_admin
  on public.payment_proofs for select to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_id
        and public.can_access_owner(o.user_id)
    )
  );

create policy payment_proofs_insert_owner
  on public.payment_proofs for insert to authenticated
  with check (
    uploaded_by = auth.uid()
    and exists (
      select 1
      from public.orders o
      where o.id = order_id
        and public.can_access_owner(o.user_id)
        and o.status in ('pending', 'pending_review')
    )
  );

revoke all on public.payment_proofs from anon;
grant select, insert on public.payment_proofs to authenticated;

-- --- RLS orders: pemilik (dan reseller induk) kelola order, admin review ----
drop policy if exists orders_select_own on public.orders;
drop policy if exists orders_insert_own on public.orders;
drop policy if exists orders_update_admin on public.orders;

create policy orders_select_owner
  on public.orders for select to authenticated
  using (public.can_access_owner(user_id));

create policy orders_insert_owner
  on public.orders for insert to authenticated
  with check (public.can_access_owner(user_id));

create policy orders_update_owner_or_admin
  on public.orders for update to authenticated
  using (public.can_access_owner(user_id))
  with check (public.can_access_owner(user_id));

-- --- Penjaga transisi status (approval idempoten di level database) --------
create or replace function public.orders_guard_transition()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  -- Pemilik: pending → pending_review (setelah unggah bukti).
  if old.status = 'pending' and new.status = 'pending_review' then
    if not public.can_access_owner(old.user_id) then
      raise exception 'Anda tidak berhak mengubah order ini.' using errcode = '42501';
    end if;
    return new;
  end if;

  -- Admin: setujui / tolak / batalkan order yang masih terbuka.
  if new.status in ('approved', 'rejected', 'cancelled') then
    if not public.is_super_admin() then
      raise exception 'Hanya admin yang boleh memverifikasi pembayaran.' using errcode = '42501';
    end if;
    if old.status not in ('pending', 'pending_review') then
      raise exception 'Order % sudah berstatus %, tidak bisa diubah ke %.',
        old.id, old.status, new.status using errcode = '22023';
    end if;
    return new;
  end if;

  raise exception 'Transisi status order tidak diizinkan (% → %).',
    old.status, new.status using errcode = '22023';
end;
$$;

create trigger orders_guard_transition
  before update of status on public.orders
  for each row execute function public.orders_guard_transition();
