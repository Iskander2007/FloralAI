-- Payments are reported after a phone transfer. Only billing_operators can activate paid access.
-- Existing records and paid periods are preserved. Legacy invoice statuses remain readable.
drop function if exists public.request_subscription_invoice_resend(uuid);

create or replace function public.request_subscription_payment(requested_plan text, requested_cycle text, customer_phone text)
returns setof public.subscription_payment_requests
language plpgsql security definer set search_path = '' as $$
declare
    payment_owner uuid := auth.uid();
    verified_email text;
    price integer;
begin
    if payment_owner is null then raise exception 'Authentication required' using errcode = '42501'; end if;
    select email into verified_email from auth.users where id = payment_owner and email_confirmed_at is not null;
    if verified_email is null then raise exception 'Verified email required' using errcode = '42501'; end if;
    if requested_plan is null or requested_plan not in ('starter', 'business')
       or requested_cycle is null or requested_cycle not in ('monthly', 'annual')
       or customer_phone is null or customer_phone !~ '^\+7[0-9]{10}$' then
        raise exception 'Invalid payment details' using errcode = '22023';
    end if;
    price := case when requested_plan = 'starter' then 9950 else 24950 end;
    if requested_cycle = 'annual' then price := price * 12 * 80 / 100; end if;
    -- Requesting payment also starts the single free week, if not started yet.
    perform public.start_business_trial(requested_plan);
    insert into public.subscription_payment_requests(owner_id, owner_email, plan, billing_cycle, amount_kzt, kaspi_phone, status)
        values (payment_owner, verified_email, requested_plan, requested_cycle, price, customer_phone, 'verification_requested')
        on conflict (owner_id) where status in ('requested', 'invoice_sent', 'verification_requested') do update set
            status = 'verification_requested', plan = excluded.plan, billing_cycle = excluded.billing_cycle,
            amount_kzt = excluded.amount_kzt, kaspi_phone = excluded.kaspi_phone, updated_at = now()
        where subscription_payment_requests.status in ('requested', 'invoice_sent');
    return query select * from public.subscription_payment_requests
        where owner_id = payment_owner and status in ('requested', 'invoice_sent', 'verification_requested');
end;
$$;
revoke all on function public.request_subscription_payment(text,text,text) from public, anon, authenticated;
grant execute on function public.request_subscription_payment(text,text,text) to authenticated;

create or replace function public.change_subscription_payment(
    payment_id uuid, requested_action text, received_amount integer default null,
    payment_reference text default null, rejection_reason text default null
) returns setof public.subscription_payment_requests
language plpgsql security definer set search_path = '' as $$
declare
    payment public.subscription_payment_requests;
    caller uuid := auth.uid();
    operator_allowed boolean := public.is_subscription_operator();
    paid_start timestamptz;
    existing_subscription public.business_subscriptions;
begin
    if caller is null then raise exception 'Authentication required' using errcode = '42501'; end if;
    select * into payment from public.subscription_payment_requests where id = payment_id for update;
    if not found then raise exception 'Payment unavailable' using errcode = '42501'; end if;
    if requested_action = 'mark_paid' then
        if payment.owner_id <> caller then raise exception 'Payment unavailable' using errcode = '42501'; end if;
        if payment.status = 'verification_requested' then return next payment; return; end if;
        if payment.status not in ('requested', 'invoice_sent') then raise exception 'Payment not reportable' using errcode = 'P0001'; end if;
        update public.subscription_payment_requests set status = 'verification_requested', updated_at = now() where id = payment.id;
    elsif requested_action in ('approve', 'reject') then
        if not operator_allowed then raise exception 'Operator required' using errcode = '42501'; end if;
        if requested_action = 'reject' then
            if payment.status = 'rejected' then return next payment; return; end if;
            if payment.status = 'approved' then raise exception 'Approved payment is immutable' using errcode = 'P0001'; end if;
            if rejection_reason is null or char_length(btrim(rejection_reason)) not between 1 and 500 then
                raise exception 'Rejection reason required' using errcode = '22023';
            end if;
            update public.subscription_payment_requests set status = 'rejected',
                rejection_reason = btrim(change_subscription_payment.rejection_reason), updated_at = now() where id = payment.id;
        else
            if received_amount is distinct from payment.amount_kzt
               or payment_reference is null or char_length(btrim(payment_reference)) not between 1 and 120 then
                raise exception 'Exact received amount and bank reference required' using errcode = '22023';
            end if;
            if payment.status = 'approved' then
                if lower(payment.bank_reference) <> lower(btrim(payment_reference)) then
                    raise exception 'Approved payment is immutable' using errcode = 'P0001';
                end if;
                return next payment; return;
            end if;
            if payment.status not in ('requested', 'invoice_sent', 'verification_requested') then
                raise exception 'Payment is not awaiting verification' using errcode = 'P0001';
            end if;
            -- Serialize approvals for the same owner before extending paid time.
            perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(payment.owner_id::text, 0));
            select * into existing_subscription from public.business_subscriptions where owner_id = payment.owner_id for update;
            paid_start := greatest(now(), existing_subscription.period_end,
                (select ends_at from public.business_trials where owner_id = payment.owner_id));
            update public.subscription_payment_requests set status = 'approved',
                bank_reference = btrim(payment_reference), approved_by = caller, approved_at = now(), updated_at = now()
                where id = payment.id;
            insert into public.business_subscriptions(owner_id, plan, period_start, period_end, last_payment_id)
                values (payment.owner_id, payment.plan, paid_start,
                    paid_start + pg_catalog.make_interval(months => case when payment.billing_cycle = 'annual' then 12 else 1 end), payment.id)
                on conflict (owner_id) do update set
                    plan = excluded.plan,
                    period_start = case when business_subscriptions.period_end > now()
                        then business_subscriptions.period_start else excluded.period_start end,
                    period_end = excluded.period_end, last_payment_id = excluded.last_payment_id;
        end if;
    else
        raise exception 'Unknown payment action' using errcode = '22023';
    end if;
    return query select * from public.subscription_payment_requests where id = payment.id;
end;
$$;
revoke all on function public.change_subscription_payment(uuid,text,integer,text,text) from public, anon, authenticated;
grant execute on function public.change_subscription_payment(uuid,text,integer,text,text) to authenticated;

