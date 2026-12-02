alter table public.clients
  add column if not exists "isPrivateCustomer" boolean not null default false;
