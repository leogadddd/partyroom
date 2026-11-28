-- Secret Santa draw (Phase 2, Part B).
-- The server picks the pairs; this function stores them and closes the lobby
-- in one transaction, so a room can only ever be drawn once.

create or replace function perform_draw(p_room uuid, p_givers uuid[], p_receivers uuid[])
returns text
language plpgsql
as $$
declare
  v_status   text;
  v_players  uuid[];
begin
  -- Lock the room so joins and a second draw wait for us.
  select status into v_status from rooms where id = p_room for update;
  if v_status is null then
    return 'room_not_found';
  end if;
  if v_status <> 'lobby' then
    return 'already_drawn';
  end if;

  select coalesce(array_agg(id order by id), '{}') into v_players from players where room_id = p_room;

  -- The draw must cover exactly the people in the room right now, each giving
  -- once and receiving once, never to themselves.
  if array_length(p_givers, 1) is distinct from array_length(v_players, 1)
     or array_length(p_receivers, 1) is distinct from array_length(v_players, 1)
     or (select array_agg(g order by g) from unnest(p_givers) g) is distinct from v_players
     or (select array_agg(r order by r) from unnest(p_receivers) r) is distinct from v_players
     or exists (select 1 from unnest(p_givers, p_receivers) as x(g, r) where g = r) then
    return 'players_changed';
  end if;

  insert into assignments (room_id, giver_id, receiver_id)
  select p_room, g, r from unnest(p_givers, p_receivers) as x(g, r);

  update rooms set status = 'drawn' where id = p_room;
  return 'ok';
end;
$$;

revoke execute on function perform_draw(uuid, uuid[], uuid[]) from public, anon, authenticated;

-- Nobody can be added to a room once names are drawn, even if a join request
-- was already in flight when the host pressed Draw.
create or replace function players_lobby_only()
returns trigger
language plpgsql
as $$
begin
  if (select status from rooms where id = new.room_id for share) <> 'lobby' then
    raise exception 'room_closed' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger players_lobby_only
  before insert on players
  for each row execute function players_lobby_only();

revoke execute on function players_lobby_only() from public, anon, authenticated;
