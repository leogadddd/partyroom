-- Host can undo a draw: drop the pairs and reopen the lobby in one transaction.
-- Players, rules and wishlists stay; a new draw makes all-new pairs.

create or replace function reset_draw(p_room uuid)
returns text
language plpgsql
as $$
declare
  v_status text;
begin
  select status into v_status from rooms where id = p_room for update;
  if v_status is null then
    return 'room_not_found';
  end if;
  if v_status <> 'drawn' then
    return 'not_drawn';
  end if;

  delete from assignments where room_id = p_room;
  update rooms set status = 'lobby' where id = p_room;
  return 'ok';
end;
$$;

revoke execute on function reset_draw(uuid) from public, anon, authenticated;
