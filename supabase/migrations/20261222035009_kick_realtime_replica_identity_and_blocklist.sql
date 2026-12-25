alter table public.room_players replica identity full;
alter table public.votes replica identity full;

alter table public.rooms
  add column if not exists kicked_user_ids uuid[] not null default '{}'::uuid[];
