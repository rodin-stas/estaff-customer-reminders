#!/bin/sh
# Выполняет скрипт на сервере E-Staff стенда: ./sm_dev/run.sh файл.js [секунд ожидания]
io="$(dirname "$0")/../sm_dev_io"
rm -f "$io/result.txt"
# Пароль тестового пользователя подставляется из .env, в скриптах его нет.
password=$(sed -n 's/^RECRUITER_TEST_PASSWORD=//p' "$(dirname "$0")/../.env")
[ -n "$password" ] || { echo "Задайте RECRUITER_TEST_PASSWORD в docker/.env"; exit 1; }
sed "s|__RECRUITER_TEST_PASSWORD__|$password|" "$1" > "$io/run.tmp" && mv "$io/run.tmp" "$io/run.js" || exit 1
i=0
while [ ! -f "$io/result.txt" ]; do
	i=$((i + 1))
	[ "$i" -gt $((${2:-60} * 5)) ] && { echo "Нет ответа от стенда"; exit 1; }
	sleep 0.2
done
sleep 0.2
cat "$io/result.txt"; echo
! head -1 "$io/result.txt" | grep -q '^ERROR'
