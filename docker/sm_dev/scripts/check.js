// Проверка правил на данных seed.js. Запускать сразу после него: docker/sm_dev/check.sh
failed = 0;

// Условия, при которых результат проверок ничего не говорит о модуле.
if ( ! lib_calendar.is_wday( CurDate ) )
	throw UserError( 'Сегодня выходной: задача не рассылает писем, проверки запускайте в рабочий день' );

if ( ArrayCount( XQuery( 'for $elem in events where $elem/id >= 100000000 return $elem/Fields( "id" )', 'ReadAll=1;' ) ) != 0 )
	throw UserError( 'Загружены нагрузочные данные, сначала удалите их: sm_dev/scripts/load_seed.sh clean' );

function check( name, actual, expected )
{
	ok = ( actual == expected );
	if ( ! ok )
		failed++;
	out += ( ok ? 'ok    ' : 'FAIL  ' ) + name + ( ok ? '' : ': ' + actual + ' вместо ' + expected ) + '\n';
}

function marks()
{
	array = XQuery( 'for $elem in sm_reminder_marks where $elem/event_id < 100000 order by $elem/id return $elem', 'ReadAll=1;' );
	return ArrayMerge( array, 'id', ' ' );
}

function run()
{
	try
	{
		sm_reminders_agent_lib.RunAgent();
		return '';
	}
	catch ( e )
	{
		return String( e );
	}
}

function setResult( eventID, occurrenceID )
{
	eventDoc = OpenDoc( 'x-db-obj://data/event/' + eventID + '.xml' );
	eventDoc.TopElem.occurrence_id = occurrenceID;
	eventDoc.Save();
}

first = '50021_customer 50031_customer 50031_supervisor 50041_customer 50041_recruiter 50041_supervisor 50111_supervisor 50131_customer 50131_supervisor 50142_customer 50161_customer 50161_recruiter 50161_supervisor';

check( 'отменённое интервью не закрывает ожидание по резюме', sm_reminders_lib.FindWaits( [50161] ).waits.length, 1 );

// Письма первого запуска. По событию 50121 адрес отклоняет почтовый сервер.
error = run();
check( 'правило 2: этапы через 2, 4 и 6 рабочих дней', marks(), first );
check( 'сбой одного письма виден в ошибке задачи', StrContains( error, 'Не обработано писем: 1 из 5' ), true );

run();
check( 'правило 4: повторный запуск ничего не добавляет', marks(), first );

// Правило 5. Ответ по одному ожиданию, затем сроки сокращаются: остальные получают следующие этапы, отвеченное нет.
setResult( 50021, 'succeeded' );
sm_reminders_settings.supervisor_wdays_num = 2;
run();
check( 'правило 5: после ответа напоминаний нет, новые сроки действуют', marks(), StrReplace( first, '50142_customer', '50142_customer 50142_supervisor' ).replace( '50131_customer', '50121_supervisor 50131_customer' ) );
sm_reminders_settings.supervisor_wdays_num = 4;

// Ответ пришёл, пока шла рассылка: письмо уже собрано, но не уходит.
sm_reminders_settings.customer_wdays_num = 1;
waits = sm_reminders_lib.FindWaits( [50011] ).waits;
letters = sm_reminders_agent_lib.BuildLetters( waits );
check( 'письмо собрано', letters.length, 1 );
setResult( 50011, 'failed' );
before = marks();
sm_reminders_agent_lib.SendLetter( letters[0] );
check( 'ответ во время рассылки отменяет письмо', marks(), before );
sm_reminders_settings.customer_wdays_num = 2;

// Рабочие дни.
check( 'с пятницы до вторника 2 рабочих дня', lib_calendar.get_date_wdays_diff( Date( 2026, 12, 15 ), Date( 2026, 12, 11 ) ), 2 );
check( 'суббота не рабочий день', lib_calendar.is_wday( Date( 2026, 12, 12 ) ), false );

// Выходной день: сегодняшний день недели временно объявлен выходным, сроки сокращены, рассылки быть не должно.
origWeekend = local_settings.weekend_day1.Value;
local_settings.weekend_day1 = WeekDay( CurDate );
lib_calendar.invalidate_annual_day_masks();
before = marks();
sm_reminders_settings.supervisor_wdays_num = 1;
sm_reminders_settings.recruiter_wdays_num = 1;
error = run();
check( 'в выходной задача ничего не отправляет', error + marks(), before );
sm_reminders_settings.supervisor_wdays_num = 4;
sm_reminders_settings.recruiter_wdays_num = 6;
local_settings.weekend_day1 = origWeekend;
lib_calendar.invalidate_annual_day_masks();

// Без даты начала задача не должна разослать напоминания по всей истории.
origDate = sm_reminders_settings.start_date.Value;
sm_reminders_settings.start_date = null;
check( 'без даты начала задача останавливается с ошибкой', StrContains( run(), 'Не задана дата' ), true );
sm_reminders_settings.start_date = origDate;

out += ( failed == 0 ? 'Все проверки пройдены' : 'Ошибок: ' + failed );
