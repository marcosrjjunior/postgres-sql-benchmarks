select * from events where id = any(:event_ids::int[])
