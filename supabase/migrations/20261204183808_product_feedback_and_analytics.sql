-- One private, editable response per signed-in owner. No public testimonials.
create table public.product_feedback (
    owner_id uuid primary key references auth.users(id) on delete cascade,
    rating smallint not null check (rating between 1 and 5),
    comment text not null check (char_length(btrim(comment)) between 10 and 2000),
    created_at timestamptz not null default now()
);
alter table public.product_feedback enable row level security;
revoke all on public.product_feedback from anon, authenticated;
grant select on public.product_feedback to authenticated;
grant insert (owner_id, rating, comment), update (owner_id, rating, comment) on public.product_feedback to authenticated;
create policy "Owners read their feedback" on public.product_feedback for select to authenticated
    using ((select auth.uid()) = owner_id);
create policy "Owners submit their feedback" on public.product_feedback for insert to authenticated
    with check ((select auth.uid()) = owner_id);
create policy "Owners edit their feedback" on public.product_feedback for update to authenticated
    using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create index sales_messages_owner_created_idx on public.sales_messages (owner_id, created_at desc);

create function public.business_activity(requested_days integer default 30)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
    owner uuid := auth.uid();
    first_day date;
    result jsonb;
begin
    if owner is null then raise exception 'Authentication required' using errcode = '42501'; end if;
    if requested_days is null or requested_days not in (7, 30) then
        raise exception 'Choose 7 or 30 days' using errcode = '22023';
    end if;
    first_day := (now() at time zone 'Asia/Almaty')::date - (requested_days - 1);
    with orders as materialized (
        select status, total_kzt, (created_at at time zone 'Asia/Almaty')::date as day
        from public.sales_orders
        where owner_id = owner and created_at >= (first_day::timestamp at time zone 'Asia/Almaty')
          and created_at <= now()
    ), messages as materialized (
        select chat_id, bot_id, role from public.sales_messages
        where owner_id = owner and created_at >= (first_day::timestamp at time zone 'Asia/Almaty')
          and created_at <= now()
    ), daily as (
        select calendar.day::date as date, count(orders.day) as orders
        from generate_series(first_day::timestamp, (now() at time zone 'Asia/Almaty')::date::timestamp, interval '1 day') as calendar(day)
        left join orders on orders.day = calendar.day::date group by calendar.day order by calendar.day
    )
    select jsonb_build_object(
        'days', requested_days, 'timezone', 'Asia/Almaty', 'from', first_day,
        'orders', (select count(*) from orders),
        'completed', (select count(*) from orders where status = 'fulfilled'),
        'cancelled', (select count(*) from orders where status = 'cancelled'),
        'conversations', (select count(distinct (bot_id, chat_id)) from messages where role = 'customer'),
        'customerMessages', (select count(*) from messages where role = 'customer'),
        'knownCompletedValueKzt', (select coalesce(sum(total_kzt), 0) from orders where status = 'fulfilled' and total_kzt is not null),
        'completedWithoutTotal', (select count(*) from orders where status = 'fulfilled' and total_kzt is null),
        'daily', (select coalesce(jsonb_agg(jsonb_build_object('date', date, 'orders', orders) order by date), '[]'::jsonb) from daily)
    ) into result;
    return result;
end;
$$;
revoke all on function public.business_activity(integer) from public, anon;
grant execute on function public.business_activity(integer) to authenticated;

-- An event-trigger helper is internal; it has no reason to be a public RPC.
do $$ begin
    if to_regprocedure('public.rls_auto_enable()') is not null then
        execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
    end if;
end $$;
