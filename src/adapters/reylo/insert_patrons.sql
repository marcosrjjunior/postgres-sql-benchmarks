insert into patrons (name, email)
select * from unnest(:names::text[], :emails::text[])
