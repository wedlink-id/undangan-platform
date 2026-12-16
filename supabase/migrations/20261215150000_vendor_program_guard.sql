-- ============================================================================
-- Fase 19 — paritas efek aktivasi vendor & penjagaan tulis program vendor.
-- 1) `vendors.active_invitations` + `level` ikut diperbarui saat
--    `vendor_activations` mencatat aktivasi (mock sudah melakukannya; di
--    Supabase sebelumnya kolom itu tidak pernah naik sehingga level tidak
--    pernah naik otomatis).
-- 2) Poin tidak bisa dicetak sendiri oleh vendor: insert positif hanya super
--    admin / service role (settlement memakai service role); vendor hanya boleh
--    memotong (delta negatif) miliknya sendiri.
-- 3) Kuota bundel hanya diterbitkan admin; vendor hanya boleh menguranginya
--    (trigger menolak penambahan sisa / perubahan jumlah / masa berlaku).
-- ============================================================================

-- --- 1) efek aktivasi vendor ------------------------------------------------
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
  update public.vendors
     set active_invitations = active_invitations + 1
   where id = new.vendor_id
  returning active_invitations into v_count;

  if v_count is null then
    return new;
  end if;

  -- Level dihitung dari konfigurasi `vendor_levels` (bukan angka hardcode).
  select level into v_level
    from public.vendor_levels
   where min_active <= v_count
   order by min_active desc
   limit 1;

  if v_level is not null then
    update public.vendors set level = v_level where id = new.vendor_id;
    update public.vendor_activations set level_after = v_level where id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists vendor_activations_apply on public.vendor_activations;
create trigger vendor_activations_apply
  after insert on public.vendor_activations
  for each row execute function public.vendor_activations_apply();

-- --- 2) point_ledger: vendor hanya boleh memotong ---------------------------
drop policy if exists point_ledger_write_admin on public.point_ledger;
drop policy if exists point_ledger_insert_admin on public.point_ledger;
create policy point_ledger_insert_admin
  on public.point_ledger for insert to authenticated
  with check (public.is_super_admin());

drop policy if exists point_ledger_spend_own on public.point_ledger;
create policy point_ledger_spend_own
  on public.point_ledger for insert to authenticated
  with check (vendor_id = auth.uid() and delta < 0);

-- --- 3) kuota bundel: terbit hanya oleh admin, pakai hanya mengurangi ------
drop policy if exists vendor_quota_own on public.vendor_quota_bundles;

drop policy if exists vendor_quota_select_own on public.vendor_quota_bundles;
create policy vendor_quota_select_own
  on public.vendor_quota_bundles for select to authenticated
  using (vendor_id = auth.uid() or public.is_super_admin());

drop policy if exists vendor_quota_insert_admin on public.vendor_quota_bundles;
create policy vendor_quota_insert_admin
  on public.vendor_quota_bundles for insert to authenticated
  with check (public.is_super_admin());

drop policy if exists vendor_quota_update_own on public.vendor_quota_bundles;
create policy vendor_quota_update_own
  on public.vendor_quota_bundles for update to authenticated
  using (vendor_id = auth.uid() or public.is_super_admin())
  with check (vendor_id = auth.uid() or public.is_super_admin());

drop policy if exists vendor_quota_delete_admin on public.vendor_quota_bundles;
create policy vendor_quota_delete_admin
  on public.vendor_quota_bundles for delete to authenticated
  using (public.is_super_admin());

create or replace function public.vendor_quota_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_super_admin() then
    return new;
  end if;
  if new.vendor_id <> old.vendor_id
     or new.plan <> old.plan
     or new.qty <> old.qty
     or new.remaining > old.remaining
     or new.amount_paid <> old.amount_paid
     or new.expires_at is distinct from old.expires_at
     or new.created_at <> old.created_at then
    raise exception 'Kuota bundel hanya dapat dikurangi oleh vendor.'
      using errcode = 'insufficient_privilege';
  end if;
  if new.remaining > 0 and new.expires_at is not null and new.expires_at <= now() then
    raise exception 'Kuota bundel sudah kedaluwarsa.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists vendor_quota_apply on public.vendor_quota_bundles;
create trigger vendor_quota_apply
  before update on public.vendor_quota_bundles
  for each row execute function public.vendor_quota_guard();
