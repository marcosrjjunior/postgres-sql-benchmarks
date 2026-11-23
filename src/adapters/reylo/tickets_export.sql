-- tickets_export
select t.id, t.patron_id, t.event_id, e.title, t.zone, t.price_cents, t.status, t.created_at
from tickets t join events e on e.id = t.event_id order by t.id
