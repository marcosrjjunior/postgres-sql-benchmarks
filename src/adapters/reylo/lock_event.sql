select sold, capacity from events where id = :event_id::int for update
