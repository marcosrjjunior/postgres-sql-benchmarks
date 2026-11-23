-- upsert_patron
insert into patrons (name, email) values (:name::text, :email::text)
on conflict (email) do update set name = excluded.name
