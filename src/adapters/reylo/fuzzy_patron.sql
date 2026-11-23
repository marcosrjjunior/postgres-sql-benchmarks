with input as (select :term::text as term)
select p.id, p.name, levenshtein(p.name, input.term) as distance
from patrons p, input
where levenshtein(p.name, input.term) <= 3
order by distance, p.id limit 10
