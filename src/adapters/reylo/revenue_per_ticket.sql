select e.id, e.title, t.id as ticket_id, t.price_cents from events e join tickets t on t.event_id = e.id
