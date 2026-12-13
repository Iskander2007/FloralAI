-- Retire the analytics RPC. Orders, conversations and private feedback stay intact.
drop function if exists public.business_activity(integer);
