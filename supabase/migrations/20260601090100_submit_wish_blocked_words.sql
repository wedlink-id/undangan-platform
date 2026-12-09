-- Filter kata terlarang dipindah ke server (SECURITY DEFINER) supaya halaman
-- publik tidak perlu (dan tidak boleh) membaca tabel blocked_words.
-- Versi ini setara submit_wish sebelumnya + pemeriksaan kata terlarang.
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

  -- Sama seperti filter aplikasi: cocokkan kata utuh (tidak peka huruf besar/kecil).
  if exists (
    select 1
    from public.blocked_words b
    where b.word <> ''
      and (lower(v_name) || ' ' || lower(v_message)) ~ (
        '\m' || regexp_replace(lower(b.word), '([.^$*+?()\[\]{}|\\])', '\\\1', 'g') || '\M'
      )
  ) then
    raise exception 'kata_terlarang' using errcode = '22023';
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
