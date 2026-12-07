-- ============================================================================
-- 02 — Helper akses + RLS (docs/04 §3 "RLS ringkas")
-- Semua tabel di public: RLS aktif. Helper SECURITY DEFINER agar tidak rekursi
-- saat policy membaca tabel profiles.
-- ============================================================================

-- --- Helper -----------------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select p.role from public.profiles p where p.id = auth.uid()),
    'client'::public.user_role
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.current_user_role() = 'super_admin';
$$;

-- Saya pemilik data, reseller induk pemilik data, atau super admin.
create or replace function public.can_access_owner(p_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    auth.uid() is not null
    and (
      p_owner = auth.uid()
      or public.is_super_admin()
      or exists (
        select 1
        from public.profiles me
        join public.profiles owner_profile on owner_profile.id = p_owner
        where me.id = auth.uid()
          and me.role = 'reseller'
          and owner_profile.reseller_id = me.id
      )
    );
$$;

-- Pemilik/reseller/super admin boleh mengelola satu undangan.
create or replace function public.can_manage_invitation(p_invitation uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.invitations i
    where i.id = p_invitation
      and public.can_access_owner(i.owner_id)
  );
$$;

-- --- Aktifkan RLS -----------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.themes enable row level security;
alter table public.invitations enable row level security;
alter table public.guest_groups enable row level security;
alter table public.guests enable row level security;
alter table public.wishes enable row level security;
alter table public.gifts enable row level security;
alter table public.media enable row level security;
alter table public.orders enable row level security;
alter table public.invitation_views enable row level security;

-- --- profiles ---------------------------------------------------------------
create policy profiles_select_self_or_managed
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.can_access_owner(id));

create policy profiles_insert_self
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

create policy profiles_update_self_or_admin
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_super_admin())
  with check (id = auth.uid() or public.is_super_admin());

create policy profiles_delete_admin
  on public.profiles for delete to authenticated
  using (public.is_super_admin());

-- --- plans (publik boleh lihat paket aktif) --------------------------------
create policy plans_select_active
  on public.plans for select to anon, authenticated
  using (is_active or public.is_super_admin());

create policy plans_write_admin
  on public.plans for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- --- themes ----------------------------------------------------------------
create policy themes_select_published
  on public.themes for select to anon, authenticated
  using (is_published or public.is_super_admin());

create policy themes_write_admin
  on public.themes for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- --- invitations -----------------------------------------------------------
create policy invitations_select_own
  on public.invitations for select to authenticated
  using (public.can_access_owner(owner_id));

create policy invitations_insert_own
  on public.invitations for insert to authenticated
  with check (public.can_access_owner(owner_id));

create policy invitations_update_own
  on public.invitations for update to authenticated
  using (public.can_access_owner(owner_id))
  with check (public.can_access_owner(owner_id));

create policy invitations_delete_own
  on public.invitations for delete to authenticated
  using (public.can_access_owner(owner_id));

-- --- Tabel yang scoped ke undangan -----------------------------------------
create policy guest_groups_manage
  on public.guest_groups for all to authenticated
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));

create policy guests_manage
  on public.guests for all to authenticated
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));

create policy gifts_manage
  on public.gifts for all to authenticated
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));

create policy media_manage
  on public.media for all to authenticated
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));

-- Tamu TIDAK boleh select/update tabel guests secara langsung (enumerasi).
-- Akses tamu hanya via RPC get_guest_by_code / submit_rsvp (migration 03).

-- --- wishes: publik insert, moderasi owner (Q8) ----------------------------
create policy wishes_select_approved_or_owner
  on public.wishes for select to anon, authenticated
  using (is_approved or public.can_manage_invitation(invitation_id));

create policy wishes_insert_public
  on public.wishes for insert to anon, authenticated
  with check (
    is_approved = true
    and exists (select 1 from public.invitations i where i.id = invitation_id)
  );

create policy wishes_update_owner
  on public.wishes for update to authenticated
  using (public.can_manage_invitation(invitation_id))
  with check (public.can_manage_invitation(invitation_id));

create policy wishes_delete_owner
  on public.wishes for delete to authenticated
  using (public.can_manage_invitation(invitation_id));

-- --- orders ----------------------------------------------------------------
create policy orders_select_own
  on public.orders for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

create policy orders_insert_own
  on public.orders for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

create policy orders_update_admin
  on public.orders for update to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- --- invitation_views ------------------------------------------------------
create policy invitation_views_select_owner
  on public.invitation_views for select to authenticated
  using (public.can_manage_invitation(invitation_id));

create policy invitation_views_insert_public
  on public.invitation_views for insert to anon, authenticated
  with check (exists (select 1 from public.invitations i where i.id = invitation_id));

-- --- Hak akses (Supabase memberi grant default; anon dibatasi) -------------
revoke all on public.profiles, public.invitations, public.guests, public.guest_groups,
  public.wishes, public.gifts, public.media, public.orders, public.invitation_views
  from anon;

grant select on public.themes, public.plans to anon;
grant insert (invitation_id, guest_id, name, message) on public.wishes to anon;
grant insert (invitation_id, guest_id, ua) on public.invitation_views to anon;
grant usage on all sequences in schema public to anon;
