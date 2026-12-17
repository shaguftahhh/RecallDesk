-- RecallDesk core records. Additive only: creates new rd_* objects and does not
-- alter or delete existing application tables. Review before applying.

create table public.rd_customers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  full_name text not null check (length(btrim(full_name)) between 1 and 160),
  email text check (email is null or length(email) <= 320),
  phone text check (phone is null or length(phone) <= 40),
  company text check (company is null or length(company) <= 160),
  notes text check (notes is null or length(notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rd_customers_id_owner_unique unique (id, owner_id)
);

create table public.rd_conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid not null,
  subject text not null default 'Support conversation'
    check (length(btrim(subject)) between 1 and 240),
  status text not null default 'open'
    check (status in ('open', 'pending', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint rd_conversations_customer_owner_fk
    foreign key (customer_id, owner_id)
    references public.rd_customers(id, owner_id) on delete restrict,
  constraint rd_conversations_id_owner_unique unique (id, owner_id),
  constraint rd_conversations_resolved_consistent check (
    (status in ('resolved', 'closed') and resolved_at is not null)
    or (status in ('open', 'pending') and resolved_at is null)
  )
);

create table public.rd_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conversation_id uuid not null,
  sender_role text not null check (sender_role in ('customer', 'agent', 'system')),
  body text not null check (length(btrim(body)) between 1 and 20000),
  delivery_status text not null default 'sent'
    check (delivery_status in ('pending', 'sent', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rd_messages_conversation_owner_fk
    foreign key (conversation_id, owner_id)
    references public.rd_conversations(id, owner_id) on delete cascade
);

create index rd_customers_owner_created_idx
  on public.rd_customers (owner_id, created_at desc);
create index rd_customers_owner_name_idx
  on public.rd_customers (owner_id, full_name);
create index rd_customers_owner_email_idx
  on public.rd_customers (owner_id, email) where email is not null;
create index rd_conversations_owner_updated_idx
  on public.rd_conversations (owner_id, updated_at desc);
create index rd_conversations_owner_status_idx
  on public.rd_conversations (owner_id, status, updated_at desc);
create index rd_conversations_customer_owner_idx
  on public.rd_conversations (customer_id, owner_id, created_at desc);
create index rd_messages_conversation_owner_created_idx
  on public.rd_messages (conversation_id, owner_id, created_at asc);
create index rd_messages_owner_created_idx
  on public.rd_messages (owner_id, created_at desc);

create or replace function public.rd_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create trigger rd_customers_touch_updated_at
  before update on public.rd_customers
  for each row execute function public.rd_touch_updated_at();
create trigger rd_conversations_touch_updated_at
  before update on public.rd_conversations
  for each row execute function public.rd_touch_updated_at();
create trigger rd_messages_touch_updated_at
  before update on public.rd_messages
  for each row execute function public.rd_touch_updated_at();

alter table public.rd_customers enable row level security;
alter table public.rd_conversations enable row level security;
alter table public.rd_messages enable row level security;

revoke all on table public.rd_customers from anon, authenticated;
revoke all on table public.rd_conversations from anon, authenticated;
revoke all on table public.rd_messages from anon, authenticated;
grant select, insert, update, delete on table public.rd_customers to authenticated;
grant select, insert, update, delete on table public.rd_conversations to authenticated;
grant select, insert, update, delete on table public.rd_messages to authenticated;

create policy rd_customers_owner_all
  on public.rd_customers for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy rd_conversations_owner_all
  on public.rd_conversations for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Parent ownership is enforced twice: a composite FK prevents mismatched
-- owner/conversation pairs, and this RLS predicate checks the parent on reads
-- and writes. Knowing another user's conversation UUID is insufficient.
create policy rd_messages_owner_parent_all
  on public.rd_messages for all to authenticated
  using (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.rd_conversations c
      where c.id = rd_messages.conversation_id
        and c.owner_id = (select auth.uid())
    )
  )
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.rd_conversations c
      where c.id = rd_messages.conversation_id
        and c.owner_id = (select auth.uid())
    )
  );
