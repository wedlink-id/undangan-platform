-- ============================================================================
-- Hardening akhir (2026-12-16) — penjaga KOLOM sensitif sebagai lapis kedua RLS.
--
-- RLS membatasi BARIS, tetapi policy `for update` mengizinkan pemilik mengubah
-- semua kolom pada baris miliknya. Tanpa penjaga ini, klien bisa menaikkan
-- `profiles.role` menjadi super_admin atau mengaktifkan undangannya sendiri
-- (`invitations.status = 'active'`) lewat REST API langsung. Trigger di bawah
-- membatasi kolom; service role/postgres (auth.uid() null) dan super admin
-- tetap bebas, dan penulisan sah dari server action memakai repository
-- service role setelah pemeriksaan sesi + kepemilikan.
-- ============================================================================

create or replace function public.is_privileged_writer()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is null or public.is_super_admin();
$$;

-- --- profiles: role, afiliasi vendor, dan status aktif ----------------------
create or replace function public.profiles_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.is_privileged_writer() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.role := 'client'::public.user_role;
    new.reseller_id := null;
    return new;
  end if;

  if new.role is distinct from old.role
     or new.reseller_id is distinct from old.reseller_id
     or new.is_active is distinct from old.is_active then
    raise exception 'Peran, afiliasi vendor, dan status aktif hanya dapat diubah admin.'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard
  before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- --- invitations: aktivasi, paket, kepemilikan, dan domain kustom -----------
create or replace function public.invitations_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.is_privileged_writer() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'trial')
       or new.activated_at is not null
       or new.activation_paid_by is not null
       or new.custom_domain is not null
       or new.domain_status <> 'none' then
      raise exception 'Undangan baru harus berupa draf/trial tanpa aktivasi atau domain.'
        using errcode = 'insufficient_privilege';
    end if;
    return new;
  end if;

  if new.owner_id is distinct from old.owner_id
     or new.vendor_id is distinct from old.vendor_id then
    raise exception 'Kepemilikan undangan hanya dapat diubah admin.'
      using errcode = 'insufficient_privilege';
  end if;

  if new.status is distinct from old.status
     or new.plan is distinct from old.plan
     or new.activated_at is distinct from old.activated_at
     or new.trial_ends_at is distinct from old.trial_ends_at
     or new.activation_paid_by is distinct from old.activation_paid_by
     or new.custom_domain is distinct from old.custom_domain
     or new.domain_status is distinct from old.domain_status
     or new.domain_checked_at is distinct from old.domain_checked_at
     or new.domain_error is distinct from old.domain_error then
    raise exception 'Status aktivasi, paket, dan domain undangan hanya dapat diubah lewat pembayaran atau admin.'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

drop trigger if exists invitations_guard on public.invitations;
create trigger invitations_guard
  before insert or update on public.invitations
  for each row execute function public.invitations_guard();

-- --- vendors: level, poin, slug, dan domain usaha ---------------------------
create or replace function public.vendors_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.is_privileged_writer()
     or current_setting('app.vendor_system', true) = 'on' then
    return new;
  end if;

  if new.level is distinct from old.level
     or new.active_invitations is distinct from old.active_invitations
     or new.reward_points is distinct from old.reward_points
     or new.slug is distinct from old.slug
     or new.custom_domain is distinct from old.custom_domain
     or new.domain_active_until is distinct from old.domain_active_until then
    raise exception 'Level, poin, slug, dan domain vendor dikelola sistem/admin.'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

drop trigger if exists vendors_guard on public.vendors;
create trigger vendors_guard
  before update on public.vendors
  for each row execute function public.vendors_guard();

-- Trigger internal yang menulis kolom di atas menandai dirinya lewat GUC
-- transaksi `app.vendor_system`, supaya penjaga tetap ketat untuk sesi vendor.
create or replace function public.point_ledger_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  balance numeric;
begin
  select coalesce(sum(delta), 0) into balance
  from public.point_ledger
  where vendor_id = new.vendor_id;

  if balance + new.delta < 0 then
    raise exception 'Saldo poin tidak cukup (saldo %, diminta %)', balance, -new.delta
      using errcode = 'check_violation';
  end if;

  perform set_config('app.vendor_system', 'on', true);
  update public.vendors
    set reward_points = balance + new.delta
  where id = new.vendor_id;
  perform set_config('app.vendor_system', 'off', true);

  return new;
end;
$$;

create or replace function public.vendor_activations_apply()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
  v_level text;
begin
  perform set_config('app.vendor_system', 'on', true);

  update public.vendors
     set active_invitations = active_invitations + 1
   where id = new.vendor_id
  returning active_invitations into v_count;

  if v_count is null then
    perform set_config('app.vendor_system', 'off', true);
    return new;
  end if;

  select level into v_level
    from public.vendor_levels
   where min_active <= v_count
   order by min_active desc
   limit 1;

  if v_level is not null then
    update public.vendors set level = v_level where id = new.vendor_id;
    update public.vendor_activations set level_after = v_level where id = new.id;
  end if;

  perform set_config('app.vendor_system', 'off', true);
  return new;
end;
$$;

drop trigger if exists vendor_activations_apply on public.vendor_activations;
create trigger vendor_activations_apply
  after insert on public.vendor_activations
  for each row execute function public.vendor_activations_apply();

-- --- orders: pembuatan order hanya lewat server (service role) ------------
-- RLS baris saja tidak cukup: klien bisa menyisipkan order bernominal 0 lewat REST.
drop policy if exists orders_insert_owner on public.orders;
drop policy if exists orders_insert_own on public.orders;

-- --- orders: hanya status pending saat dibuat pemilik; nominal tidak bisa diubah ---
create or replace function public.orders_guard_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.is_privileged_writer() then
    return new;
  end if;
  if new.status <> 'pending' then
    raise exception 'Order baru harus berstatus pending.'
      using errcode = 'insufficient_privilege';
  end if;
  if new.amount < 0 or new.admin_fee < 0 then
    raise exception 'Nominal order tidak valid.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists orders_guard_insert on public.orders;
create trigger orders_guard_insert
  before insert on public.orders
  for each row execute function public.orders_guard_insert();

create or replace function public.orders_guard_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.is_privileged_writer() then
    return new;
  end if;
  if new.invitation_id is distinct from old.invitation_id
     or new.user_id is distinct from old.user_id
     or new.plan is distinct from old.plan
     or new.previous_plan is distinct from old.previous_plan
     or new.kind is distinct from old.kind
     or new.base_amount is distinct from old.base_amount
     or new.credit_amount is distinct from old.credit_amount
     or new.admin_fee is distinct from old.admin_fee
     or new.amount is distinct from old.amount
     or new.provider is distinct from old.provider
     or new.provider_ref is distinct from old.provider_ref
     or new.paid_at is distinct from old.paid_at then
    raise exception 'Nominal, paket, dan referensi pembayaran order tidak dapat diubah pemilik.'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

drop trigger if exists orders_guard_fields on public.orders;
create trigger orders_guard_fields
  before update on public.orders
  for each row execute function public.orders_guard_fields();
