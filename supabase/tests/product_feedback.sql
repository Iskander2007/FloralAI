-- Run against an existing workspace. All fixtures and edits are rolled back.
begin;
do $$
declare first_owner uuid; second_owner uuid; first_business uuid; second_business uuid;
begin
    select owner_id, id into first_owner, first_business from public.telegram_businesses order by owner_id limit 1;
    select owner_id, id into second_owner, second_business from public.telegram_businesses where owner_id <> first_owner order by owner_id limit 1;
    if second_owner is null then raise exception 'Two business profiles required'; end if;
    perform set_config('floral.test_owner', first_owner::text, true);
    perform set_config('floral.other_owner', second_owner::text, true);
end $$;
select set_config('request.jwt.claim.sub',current_setting('floral.test_owner'),true);
set local role authenticated;
do $$
begin
    insert into public.product_feedback(owner_id,rating,comment) values(auth.uid(),4,'Rollback-only feedback fixture')
      on conflict(owner_id) do update set owner_id=excluded.owner_id,rating=excluded.rating,comment=excluded.comment;
    if not exists(select 1 from public.product_feedback where owner_id=auth.uid() and rating=4) then raise exception 'Feedback not saved'; end if;
    begin
      update public.product_feedback set owner_id=current_setting('floral.other_owner')::uuid where owner_id=auth.uid();
      raise exception 'Feedback reassigned';
    exception when insufficient_privilege then null; when unique_violation then null; end;
    begin
      update public.product_feedback set rating=0 where owner_id=auth.uid();
      raise exception 'Invalid rating accepted';
    exception when check_violation then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('floral.other_owner'),true);
set local role authenticated;
do $$
begin
    if exists(select 1 from public.product_feedback where owner_id=current_setting('floral.test_owner')::uuid) then raise exception 'Other feedback visible'; end if;
    update public.product_feedback set comment='Unauthorized feedback change' where owner_id=current_setting('floral.test_owner')::uuid;
    if found then raise exception 'Other feedback updated'; end if;
    begin
      insert into public.product_feedback(owner_id,rating,comment) values(current_setting('floral.test_owner')::uuid,5,'Unauthorized feedback insert');
      raise exception 'Other feedback inserted';
    exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'Owner isolation, feedback upsert and input constraints passed; fixtures rolled back.' as result;
rollback;
