#!/bin/sh
# Перезапускает E-Staff и ждёт готовности. Нужен после правки файлов модуля.
cd "$(dirname "$0")/.." || exit 1
docker compose restart estaff >/dev/null 2>&1
since=$(docker inspect -f '{{.State.StartedAt}}' "$(docker compose ps -q estaff)")
i=0
until docker compose logs --since "$since" estaff 2>&1 | grep -q 'Server started'; do
	i=$((i + 1)); [ "$i" -gt 90 ] && { docker compose logs --tail 20 estaff; exit 1; }
	sleep 1
done
