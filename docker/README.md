# Локальный стенд E-Staff для тестового задания 2

Отдельный Docker Compose-проект `sm-test-task-2` с сервисами `estaff` (E-Staff Server, сетевая версия) и `db` (PostgreSQL 18.4). Со стендом задания 1 (`sm-hcm`) не связан: своя сеть, свои тома и порты. Команды ниже выполняются из каталога `docker`.

Основа: [инструкция E-Staff «Установка сетевой версии через Docker»](https://support.e-staff.ru/_wt/7070559059482490126).

## Состав

| Файл | Назначение | В Git |
|---|---|---|
| `compose.yaml` | Сервисы, порты, тома, проверки состояния | да |
| `.env` / `.env.example` | Образы, внешние порты, часовой пояс, пароль PostgreSQL | только пример |
| `app3.xfp` | Файл лицензии E-Staff | нет |
| `config/app_config.xml` | Каталоги данных и журналов, подключение к PostgreSQL | только пример |
| `config/xHttp1.ini` | Порт внутри контейнера (9000) | да |
| `spxml_data/sx_server_settings.xml` | Логин и пароль технического администратора | только пример |
| `spxml_data/auth_settings.xml` | Парольная политика | да |

Основная база лежит в PostgreSQL, том `sm-test-task-2_postgres-data`. Файловые данные E-Staff и журналы лежат в томе `sm-test-task-2_estaff-data` (`/EStaff_Server_Data` в контейнере).

## Первый запуск

1. Скачать архив образа Ubuntu по ссылке из инструкции, распаковать, затем:

   ```bash
   docker load -i estaff-server-ubuntu.tar
   ```

2. Положить лицензию `app3.xfp` в корень этого каталога.
3. Создать локальные файлы и заменить в них `CHANGE_ME`. Пароль PostgreSQL в `.env` и `config/app_config.xml` должен совпадать, пароль администратора E-Staff задаётся в `spxml_data/sx_server_settings.xml`:

   ```bash
   cp .env.example .env
   cp config/app_config.example.xml config/app_config.xml
   cp spxml_data/sx_server_settings.example.xml spxml_data/sx_server_settings.xml
   ```

4. Запустить:

   ```bash
   docker compose up -d
   ```

Файлы `app3.xfp`, `app_config.xml` и `sx_server_settings.xml` должны существовать до запуска: вместо отсутствующего файла лицензии Docker создаст каталог.

## Работа

Адрес: <http://localhost:9000>. Вход: логин `admin`, пароль из `spxml_data/sx_server_settings.xml`.

```bash
docker compose ps
docker compose logs --tail=100 estaff
docker compose stop
docker compose start
```

`docker compose down -v` удаляет тома со всеми данными E-Staff и PostgreSQL.

После правки `config/app_config.xml` нужен `docker compose restart estaff`.

Если порт 9000 занят, изменить `ESTAFF_HOST_PORT` в `.env` и выполнить `docker compose up -d`.

## Проверка модуля

Каталог `../sm_reminders` подключён к контейнеру только для чтения. Рядом подключён служебный модуль `sm_dev`: он выполняет на сервере скрипты из `sm_dev_io/run.js`. **`sm_dev` нужен только стенду, на рабочий сервер его ставить нельзя.**

В отдельном окне запустить перехватчик почты. Он складывает письма в `sm_dev_io/mail` и ничего не отправляет наружу:

```bash
python3 sm_dev/mail_catcher.py
```

Создать тестовые данные и проверить правила:

```bash
sm_dev/check.sh
```

Если хотя бы одна проверка не прошла, `check.sh` завершается с ненулевым кодом. Он не запускается в выходной и при загруженных нагрузочных данных: сначала нужен `sm_dev/scripts/load_seed.sh clean`.

| Команда | Что делает |
|---|---|
| `sm_dev/restart.sh` | Перезапускает E-Staff после правки модуля |
| `sm_dev/run.sh sm_dev/scripts/seed.js` | Создаёт тестовые данные заново, даты считаются от сегодняшнего дня |
| `sm_dev/run.sh sm_dev/scripts/run_agent.js` | Запускает фоновую задачу |
| `sm_dev/scripts/load_seed.sh` | Добавляет 500 тысяч событий, с параметром `clean` удаляет их |
| `sm_dev/run.sh sm_dev/scripts/load_measure.js` | Измеряет время поиска ожиданий |

Тестовый рекрутер: логин `recruiter-test`, пароль в `RECRUITER_TEST_PASSWORD` из `.env`.

## Обновление образа

Загрузить новый архив через `docker load`, затем `docker compose up -d --force-recreate`. Данные в томах сохраняются.

## Особенности стенда

- Каталог программы `/EStaff_Server` не вынесен в том. Иначе том сохранял бы старую версию программы, и новый образ фактически не применялся бы.
- Данные пишутся в `/EStaff_Server_Data`, как в инструкции вендора.
- Порт открыт только на `127.0.0.1`.
- База в PostgreSQL, а не в файловом хранилище.
- Пароли и лицензия исключены из Git.

## MS SQL

Серверная сборка E-Staff для Linux (02.11.2026) не работает с MS SQL. С `<type>sql</type>` и `<db_type>mssql</db_type>` в `config/app_config.xml` сервер завершается при запуске с ошибкой `No storage provider of this type`. С `postgresql` тот же запуск доходит до подключения к базе. [Инструкция по MS SQL](https://support.e-staff.ru/_wt/7064958135978188430/idparent/7064958055690959032/watype/6993178215038316141) описывает сервер под Windows.

## PostgreSQL

Внешняя база выбрана потому, что фоновая задача из ТЗ рассчитана на сотни тысяч событий: по ним нужны индексы и SQL-запросы.

[Инструкция E-Staff](https://support.e-staff.ru/_wt/7064958104025575696/idparent/7064958055690959032/watype/6993178215038316141) (PostgreSQL не ниже 12) переносит данные через приложение «E-Staff Server» под Windows. Здесь перенос не понадобился: в файловой базе были только стандартные справочники и шаблоны. Подключение задано блоком `<storage>` в `config/app_config.xml`, таблицы и справочники E-Staff создал сам при первом запуске.

Подключение с компьютера: `localhost:15432`, база и пользователь `estaff`, пароль из `.env`. Консоль:

```bash
docker compose exec db psql -U estaff
```

Резервная копия:

```bash
docker compose exec -T db pg_dump -U estaff -Fc estaff > estaff.dump
```
