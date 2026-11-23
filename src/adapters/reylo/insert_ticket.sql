insert into tickets (patron_id, event_id, zone, price_cents)
values (:patron_id::int, :event_id::int, :zone::text, :price_cents::int)
returning id
