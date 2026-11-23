select id, patron_id, event_id, zone, price_cents from tickets
where id > :cursor::int order by id limit :page_size::int
