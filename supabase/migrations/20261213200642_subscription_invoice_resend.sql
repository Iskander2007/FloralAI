-- A missing invoice can be returned to the manual sending queue by its owner.
-- This changes only a request status; it never sends a bank invoice or grants access.
create function public.request_subscription_invoice_resend(payment_id uuid)
returns setof public.subscription_payment_requests
language plpgsql security definer set search_path = '' as $$
declare payment public.subscription_payment_requests;
begin
    if auth.uid() is null then
        raise exception 'Authentication required' using errcode = '42501';
    end if;
    select * into payment from public.subscription_payment_requests
        where id = payment_id and owner_id = auth.uid() for update;
    if not found then
        raise exception 'Payment request unavailable' using errcode = '42501';
    end if;
    if payment.status = 'requested' then
        return next payment;
        return;
    end if;
    if payment.status <> 'invoice_sent' then
        raise exception 'Only an unpaid invoice can be resent' using errcode = 'P0001';
    end if;
    return query update public.subscription_payment_requests
        set status = 'requested', updated_at = now()
        where id = payment.id returning *;
end;
$$;
revoke all on function public.request_subscription_invoice_resend(uuid) from public, anon, authenticated;
grant execute on function public.request_subscription_invoice_resend(uuid) to authenticated;
