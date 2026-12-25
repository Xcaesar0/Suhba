-- Safeguard: automatically delete parent rooms row when its last room_players row is removed.
-- Safe with createRoom (fires AFTER DELETE only) and leave_room host transfers
-- (does nothing when at least one player remains).

create or replace function public.trg_delete_empty_room()
returns trigger
language plpgsql
security definer
set search_path = 'public'
as $$
begin
  if not exists (
    select 1 from public.room_players where room_id = old.room_id
  ) then
    delete from public.rooms where id = old.room_id;
  end if;
  return old;
end;
$$;

revoke all on function public.trg_delete_empty_room() from public;

drop trigger if exists on_room_player_leave_delete_empty_room on public.room_players;
create trigger on_room_player_leave_delete_empty_room
after delete on public.room_players
for each row execute function public.trg_delete_empty_room();
