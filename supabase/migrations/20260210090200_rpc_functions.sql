-- ============================================================================
-- 03 — RPC publik (docs/04 §3)
-- Tamu tidak pernah membaca tabel secara langsung: hanya lewat fungsi ini.
-- ============================================================================

-- --- Undangan publik -------------------------------------------------------
create or replace function public.public_invitation(p_slug text)
returns table (
  id uuid,
  slug text,
  theme_slug text,
  lang text,
  status text,
  plan public.plan_tier,
  content jsonb,
  design jsonb,
  section_order text[],
  section_visible jsonb,
  music jsonb
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    i.id,
    i.slug,
    i.theme_slug,
    i.lang,
    i.status,
    i.plan,
    i.content,
    i.design,
    i.section_order,
    i.section_visible,
    i.music
  from public.invitations i
  where i.slug = p_slug
    and i.status in ('trial', 'active')
  limit 1;
$$;

-- --- Tamu berdasarkan kode (link personal) ---------------------------------
create or replace function public.get_guest_by_code(p_invitation uuid, p_code text)
returns table (
  id uuid,
  name text,
  salutation text,
  code text,
  group_id uuid,
  pax_limit int,
  rsvp_status text,
  rsvp_pax int,
  content_override jsonb
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    g.id,
    g.name,
    g.salutation,
    g.code,
    g.group_id,
    g.pax_limit,
    g.rsvp_status,
    g.rsvp_pax,
    coalesce(gg.content_override, '{}'::jsonb) as content_override
  from public.guests g
  left join public.guest_groups gg on gg.id = g.group_id
  where g.invitation_id = p_invitation
    and g.code = lower(trim(p_code))
  limit 1;
$$;

-- --- RSVP per tamu ---------------------------------------------------------
create or replace function public.submit_rsvp(
  p_invitation uuid,
  p_code text,
  p_status text,
  p_pax int default 1,
  p_note text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_guest public.guests;
  v_pax int;
begin
  if p_status not in ('hadir', 'tidak', 'ragu') then
    raise exception 'status_rsvp_tidak_valid' using errcode = '22023';
  end if;

  select * into v_guest
  from public.guests
  where invitation_id = p_invitation
    and code = lower(trim(p_code));

  if not found then
    raise exception 'tamu_tidak_ditemukan' using errcode = 'P0002';
  end if;

  v_pax := case when p_status = 'hadir' then coalesce(p_pax, 1) else 0 end;

  if v_pax > v_guest.pax_limit then
    raise exception 'jumlah_tamu_melebihi_batas' using errcode = '22023';
  end if;

  if p_note is not null and char_length(p_note) > 500 then
    raise exception 'catatan_terlalu_panjang' using errcode = '22023';
  end if;

  update public.guests
  set rsvp_status = p_status,
      rsvp_pax = v_pax,
      rsvp_note = nullif(trim(coalesce(p_note, '')), ''),
      rsvp_at = now()
  where id = v_guest.id;

  return true;
end;
$$;

-- --- Kirim ucapan (tanpa membuka akses tabel guests) -----------------------
create or replace function public.submit_wish(
  p_invitation uuid,
  p_code text,
  p_name text,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_guest_id uuid;
  v_id uuid;
  v_name text := trim(coalesce(p_name, ''));
  v_message text := trim(coalesce(p_message, ''));
begin
  if char_length(v_name) < 1 or char_length(v_name) > 100 then
    raise exception 'nama_tidak_valid' using errcode = '22023';
  end if;
  if char_length(v_message) < 1 or char_length(v_message) > 500 then
    raise exception 'pesan_tidak_valid' using errcode = '22023';
  end if;
  if not exists (select 1 from public.invitations i where i.id = p_invitation) then
    raise exception 'undangan_tidak_ditemukan' using errcode = 'P0002';
  end if;

  if p_code is not null and trim(p_code) <> '' then
    select g.id into v_guest_id
    from public.guests g
    where g.invitation_id = p_invitation
      and g.code = lower(trim(p_code));
  end if;

  insert into public.wishes (invitation_id, guest_id, name, message)
  values (p_invitation, v_guest_id, v_name, v_message)
  returning id into v_id;

  return v_id;
end;
$$;

-- --- Catat kunjungan (non-blocking dari server action) ---------------------
create or replace function public.track_open(
  p_slug text,
  p_code text default null,
  p_ua text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_invitation uuid;
  v_guest uuid;
begin
  select i.id into v_invitation from public.invitations i where i.slug = p_slug limit 1;
  if v_invitation is null then
    return;
  end if;

  if p_code is not null and trim(p_code) <> '' then
    update public.guests g
    set opened_at = coalesce(g.opened_at, now()),
        open_count = g.open_count + 1
    where g.invitation_id = v_invitation
      and g.code = lower(trim(p_code))
    returning g.id into v_guest;
  end if;

  insert into public.invitation_views (invitation_id, guest_id, ua)
  values (v_invitation, v_guest, left(coalesce(p_ua, ''), 400));
end;
$$;

-- --- Hak eksekusi ----------------------------------------------------------
grant execute on function public.public_invitation(text) to anon, authenticated;
grant execute on function public.get_guest_by_code(uuid, text) to anon, authenticated;
grant execute on function public.submit_rsvp(uuid, text, text, int, text) to anon, authenticated;
grant execute on function public.submit_wish(uuid, text, text, text) to anon, authenticated;
grant execute on function public.track_open(text, text, text) to anon, authenticated;

-- Helper internal tidak perlu dipanggil klien.
revoke execute on function public.can_access_owner(uuid) from anon;
revoke execute on function public.can_manage_invitation(uuid) from anon;
revoke execute on function public.current_user_role() from anon;
