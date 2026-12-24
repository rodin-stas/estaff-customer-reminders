#!/bin/sh
# Нагрузочные данные прямо в PostgreSQL стенда: 500 тыс. событий, 100 тыс. кандидатов, 1000 вакансий, 200 заказчиков.
# Номера объектов начинаются с 100 млн. Удаление: ./load_seed.sh clean
cd "$(dirname "$0")/../.." || exit 1
clean="
delete from sm_reminder_marks where event_id >= 100000000;
delete from events where id >= 100000000;
delete from candidates where id >= 100000000;
delete from vacancies where id >= 100000000;
delete from persons where id >= 100000000;"
[ "$1" = clean ] && { echo "$clean" | docker compose exec -T db psql -q -U estaff -d estaff; exit; }

docker compose exec -T db psql -q -v ON_ERROR_STOP=1 -U estaff -d estaff <<SQL
begin;
$clean
-- Строки копируются с объектов из seed.js, меняются только перечисленные поля.
insert into persons
select r.* from persons t, generate_series(0, 199) n, lateral jsonb_populate_record(t, jsonb_build_object(
	'id', 100000000 + n, 'lastname', 'Нагрузка' || n, 'fullname', 'Нагрузка' || n || ' Заказчик', 'email', 'load' || n || '@example.test')) r
where t.id = 7003;

insert into vacancies
select r.* from vacancies t, generate_series(0, 999) n, lateral jsonb_populate_record(t, jsonb_build_object(
	'id', 100000000 + n, 'name', 'Вакансия ' || n, 'is_active', n % 5 <> 0, 'orig_rr_person_id', 100000000 + n % 200)) r
where t.id = 6001;

insert into candidates
select r.* from candidates t, generate_series(0, 99999) n, lateral jsonb_populate_record(t, jsonb_build_object(
	'id', 100000000 + n, 'lastname', 'Кандидат' || n, 'fullname', 'Кандидат' || n || ' Нагрузка',
	'spots', '<spots><spot><vacancy_id>' || 100000000 + n % 1000 || '</vacancy_id><is_active>1</is_active></spot></spots>')) r
where t.id = 5001;

-- По 5 событий на кандидата за три года. Резюме у заказчика без ответа остаётся у каждого 21-го кандидата.
insert into events
select r.* from events t, generate_series(0, 99999) n, generate_series(0, 4) k, lateral jsonb_populate_record(t, jsonb_build_object(
	'id', 100000000 + n * 5 + k,
	'type_id', (array['vacancy_response','candidate_phone_call','interview','comment','rr_resume_review'])[k + 1],
	'occurrence_id', case when k = 4 and n % 21 = 0 then '' else 'succeeded' end,
	'date', now() - ((n * 7919) % 1095 + 5 - k) * interval '1 day',
	'candidate_id', 100000000 + n, 'vacancy_id', 100000000 + n % 1000)) r
where t.id = 50021;
commit;
analyze events; analyze candidates; analyze vacancies; analyze persons;
select count(*) as events, count(*) filter (where type_id = 'rr_resume_review' and occurrence_id = '') as open_reviews from events;
SQL
