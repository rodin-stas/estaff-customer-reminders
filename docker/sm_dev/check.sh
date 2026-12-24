#!/bin/sh
# Полная проверка на стенде: тестовые данные, правила, содержимое писем и журнала.
# До запуска: python3 sm_dev/mail_catcher.py
cd "$(dirname "$0")/.." || exit 1
rm -rf sm_dev_io/mail
sm_dev/run.sh sm_dev/scripts/seed.js >/dev/null || exit 1
result=$(sm_dev/run.sh sm_dev/scripts/check.js); code=$?
echo "$result"
[ "$code" -eq 0 ] || exit 1
echo "$result" | grep -q '^FAIL' && exit 1

# Правило 6: телефон, почта и зарплатные ожидания тестовых кандидатов.
private='79990001122|secret-candidate|987654'
grep -rlE "$private" sm_dev_io/mail && { echo "FAIL  личные данные в письмах"; exit 1; }
docker compose exec -T estaff grep -rlE "$private" /EStaff_Server_Data/Logs && { echo "FAIL  личные данные в журналах"; exit 1; }
echo "ok    правило 6: личных данных нет в письмах и журналах"

# Правило 3: одно письмо на человека за запуск. Рассылка доходила до получателей дважды:
# при первом запуске по одному письму четверым, после смены сроков ещё одно руководителю head.
expected='customer@example.test director@example.test head@example.test head@example.test recruiter@example.test'
actual=$(grep -h '^To:' sm_dev_io/mail/*.txt | sed 's/^To: //' | sort | xargs)
[ "$actual" = "$expected" ] || { echo "FAIL  правило 3: письма ушли: $actual, ожидались: $expected"; exit 1; }
echo "ok    правило 3: одно письмо на человека за запуск"
