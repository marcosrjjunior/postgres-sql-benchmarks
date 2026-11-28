select p.id as patron_id, p.name, t.id as ticket_id, t.price_cents, e.id as event_id, e.title from patrons p join tickets t on t.patron_id = p.id join events e on e.id = t.event_id
