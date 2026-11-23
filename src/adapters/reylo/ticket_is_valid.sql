select exists (select 1 from tickets where id = :id::int and status = 'valid') as allowed
