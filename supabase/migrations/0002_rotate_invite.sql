-- Rotate an invite code (owner only). Returns the new plaintext code once.
create or replace function public.rotate_invite_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_couple_id uuid;
  v_code text;
  v_hash text;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;

  select m.couple_id into v_couple_id
  from public.couple_members m
  where m.user_id = auth.uid() and m.is_active and m.role = 'owner'
  limit 1;
  if v_couple_id is null then raise exception 'not_owner'; end if;

  loop
    v_code := upper(substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 8));
    v_hash := encode(extensions.digest(v_code, 'sha256'), 'hex');
    exit when not exists (select 1 from public.couples where invite_code_hash = v_hash);
  end loop;

  update public.couples set invite_code_hash = v_hash where id = v_couple_id;
  return v_code;
end;
$$;
