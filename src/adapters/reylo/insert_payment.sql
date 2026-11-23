insert into payments (ticket_id, amount_cents, status) values (:ticket_id::int, :amount_cents::int, 'captured')
