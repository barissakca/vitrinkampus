begin;
create table if not exists public.basket_payments(
 id uuid primary key, buyer uuid not null references public.profiles,
 method text not null check(method in ('card','transfer')),
 total numeric(16,2) not null check(total>0), created_at timestamptz not null default now()
);
alter table public.basket_payments enable row level security;
revoke all on public.basket_payments from public,anon,authenticated;
alter table public.orders add column if not exists payment_id uuid references public.basket_payments;
create index if not exists orders_payment on public.orders(payment_id) where payment_id is not null;

-- One simulated payment. Per-item fulfillment and refunds remain independent.
create or replace function public.pay_basket(actor uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 line jsonb; ticket jsonb; payment uuid:=(d->>'payment')::uuid;
 amount numeric:=0; ids uuid[]:='{}'; product uuid;
begin
 if jsonb_typeof(d->'items') is distinct from 'array' or coalesce(jsonb_array_length(d->'items'),0)=0 then raise exception 'Ürün seç'; end if;
 if (select count(distinct (v->>'listing')::uuid) from jsonb_array_elements(d->'items') v)<>jsonb_array_length(d->'items') then raise exception 'Geçersiz sepet.'; end if;
 -- Consistent listing lock order prevents conflicting carts from locking in opposite order.
 for line in select v from jsonb_array_elements(d->'items') v order by (v->>'listing')::uuid loop
   product:=(line->>'listing')::uuid;
   perform 1 from listings where id=product for update;
   perform 1 from cart where listing=product and member=actor for update;
   if not found then raise exception 'Sepet değişti. Sayfayı yenileyin.'; end if;
   ticket:=public.market(actor,'checkout',jsonb_build_object(
     'listing',product,'kind',line->>'kind','method',d->>'method','place',line->>'place',
     'starts',line->>'starts','ends',line->>'ends','note',line->>'note'));
   if (ticket->>'total')::numeric*100 is distinct from (line->>'cents')::numeric then
     raise exception 'Fiyat değişti. Sepeti yenileyin.';
   end if;
   amount:=amount+(ticket->>'total')::numeric;
   ids:=array_append(ids,(ticket->>'id')::uuid);
 end loop;
 insert into basket_payments(id,buyer,method,total) values(payment,actor,d->>'method',amount);
 foreach product in array ids loop
   perform public.market(actor,'pay',jsonb_build_object('id',product));
 end loop;
 update orders set payment_id=payment where id=any(ids);
 return jsonb_build_object('payment',payment,'total',amount,'orders',ids);
end $$;
revoke all on function public.pay_basket(uuid,jsonb) from public,authenticated,anon;
grant execute on function public.pay_basket(uuid,jsonb) to service_role;
commit;
