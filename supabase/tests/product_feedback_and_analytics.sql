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
    -- Temporary access for fixture insertion; original trials are restored by rollback.
    insert into public.business_trials(owner_id,selected_plan,started_at,ends_at)
    values(first_owner,'starter',now(),now()+interval '168 hours'),(second_owner,'starter',now(),now()+interval '168 hours')
    on conflict(owner_id) do update set started_at=excluded.started_at, ends_at=excluded.ends_at;
    insert into public.sales_messages (owner_id,business_id,chat_id,source_update_id,role,content)
    values (first_owner,first_business,-900001,-900001,'customer','Rollback-only analytics fixture'),
           (second_owner,second_business,-900002,-900002,'customer','Rollback-only other-owner fixture');
    insert into public.sales_orders(owner_id,business_id,chat_id,source_update_id,status,customer_name,customer_phone,delivery_address,delivery_date,product_name,product_price_kzt,delivery_fee_kzt,total_kzt,business_snapshot)
    values(first_owner,first_business,-900001,-900001,'fulfilled','QA fixture','+70000000000','Rollback-only address','QA date','QA bouquet',1000,200,1200,'{}'),
          (second_owner,second_business,-900002,-900002,'fulfilled','QA fixture','+70000000000','Rollback-only address','QA date','QA bouquet',5000,200,5200,'{}');
end $$;
select set_config('request.jwt.claim.sub',current_setting('floral.test_owner'),true);
set local role authenticated;
do $$
declare activity jsonb; expected bigint; seen bigint;
begin
    activity := public.business_activity(7);
    select count(*) into expected from public.sales_messages where role='customer'
      and created_at >= (((now() at time zone 'Asia/Almaty')::date - 6)::timestamp at time zone 'Asia/Almaty') and created_at <= now();
    if (activity->>'customerMessages')::bigint <> expected then raise exception 'Activity crossed an owner boundary'; end if;
    select coalesce(sum(total_kzt),0) into expected from public.sales_orders where status='fulfilled'
      and created_at >= (((now() at time zone 'Asia/Almaty')::date - 6)::timestamp at time zone 'Asia/Almaty') and created_at <= now();
    if (activity->>'knownCompletedValueKzt')::bigint <> expected then raise exception 'Order value crossed an owner boundary'; end if;
    if jsonb_array_length(activity->'daily') <> 7 then raise exception 'Wrong number of days'; end if;
    select sum((day->>'orders')::bigint) into seen from jsonb_array_elements(activity->'daily') as day;
    if seen <> (activity->>'orders')::bigint then raise exception 'Daily totals do not match'; end if;
    if (select count(*) from public.sales_messages where chat_id=-900002) <> 0 then raise exception 'Other customer messages exposed'; end if;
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
    begin
      perform public.business_activity(365);
      raise exception 'Unsupported range accepted';
    exception when invalid_parameter_value then null; end;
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
select 'Analytics totals, owner isolation, feedback upsert and input constraints passed; fixtures rolled back.' as result;
rollback;
