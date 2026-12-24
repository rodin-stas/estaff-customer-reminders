// Тестовые данные: небольшая оргструктура, вакансии и по одному кандидату на каждый случай из правил.
// Повторный запуск возвращает данные в исходное состояние и удаляет отметки об отправке по ним.

function save( type, id, data )
{
	doc = DefaultDb.OpenNewObjectDoc( type, id );
	for ( name in data )
		doc.TopElem.Child( name ).Value = data[name];
	return doc;
}

function wdaysAgo( num )
{
	return DateNewTime( lib_calendar.get_date_wdays_offset( CurDate, 0 - num ), 12, 0 );
}

function person( id, lastname, division, isHead, email )
{
	save( 'person', id, { lastname: lastname, firstname: 'Тест', is_own_person: true, division_id: division, is_division_head: isHead, email: email } ).Save();
}

function vacancy( id, name, customer, state )
{
	save( 'vacancy', id, { name: name, orig_rr_person_id: customer, user_id: 9001, state_id: state, start_date: wdaysAgo( 30 ) } ).Save();
}

// events: [[тип, результат, рабочих дней назад], ...]
function candidate( id, lastname, vacancyID, events )
{
	num = 0;
	for ( event in events )
	{
		num++;
		save( 'event', id * 10 + num, { type_id: event[0], occurrence_id: event[1], date: wdaysAgo( event[2] ), candidate_id: id, vacancy_id: vacancyID, user_id: 9001 } ).Save();
	}

	doc = save( 'candidate', id, { lastname: lastname, firstname: 'Кандидат', mobile_phone: '+79990001122', email: 'secret-candidate@example.test', user_id: 9001 } );
	doc.TopElem.salary = 987654;
	doc.TopElem.spots.Clear();
	doc.TopElem.spots.AddChild().vacancy_id = vacancyID;
	doc.TopElem.update_state();
	doc.Save();
}

for ( mark in ArraySelectAll( XQuery( 'for $elem in sm_reminder_marks where $elem/event_id < 100000 return $elem' ) ) )
	DeleteDoc( mark.ObjectUrl );

save( 'division', 8001, { name: 'Дирекция' } ).Save();
save( 'division', 8002, { name: 'Разработка', parent_id: 8001 } ).Save();

person( 7001, 'Директоров', 8001, true, 'director@example.test' );
person( 7002, 'Начальников', 8002, true, 'head@example.test' );
person( 7003, 'Заказчиков', 8002, false, 'customer@example.test' );
person( 7004, 'Безадресный', 8002, false, '' );
person( 7005, 'Недоступный', 8002, false, 'reject@example.test' );
person( 7006, 'Рекрутеров', 8001, false, 'recruiter@example.test' );
// Учётная запись только для локального стенда с тестовыми данными.
save( 'user', 9001, { login: 'recruiter-test', person_id: 7006, is_recruiter: true, access_role_id: 'full', password: '__RECRUITER_TEST_PASSWORD__' } ).Save();

vacancy( 6001, 'Разработчик', 7003, 'vacancy_opened' );
vacancy( 6002, 'Аналитик', 7004, 'vacancy_opened' );
vacancy( 6003, 'Тестировщик', 7003, 'vacancy_closed' );
vacancy( 6004, 'Дизайнер', 7005, 'vacancy_opened' );
vacancy( 6005, 'Тимлид', 7002, 'vacancy_opened' );

candidate( 5001, 'ОдинДень', 6001, [['rr_resume_review','',1]] );
candidate( 5002, 'ДваДня', 6001, [['rr_resume_review','',2]] );
candidate( 5003, 'ЧетыреДня', 6001, [['rr_interview','',4]] );
candidate( 5004, 'ШестьДней', 6001, [['rr_resume_review','',6]] );
candidate( 5005, 'Отвечен', 6001, [['rr_resume_review','succeeded',6]] );
candidate( 5006, 'ОтказЗаказчика', 6001, [['rr_resume_review','',6],['rr_reject','',3]] );
candidate( 5007, 'НазначеноИнтервью', 6001, [['rr_resume_review','',6],['rr_interview','scheduled',-2]] );
candidate( 5008, 'ИнтервьюНеОтмечено', 6001, [['rr_interview','scheduled',3]] );
candidate( 5009, 'Самоотказ', 6001, [['rr_resume_review','',6],['self_reject','',1]] );
candidate( 5010, 'ВакансияЗакрыта', 6003, [['rr_resume_review','',6]] );
candidate( 5011, 'ЗаказчикБезПочты', 6002, [['rr_resume_review','',4]] );
candidate( 5012, 'СбойПочты', 6004, [['rr_resume_review','',3]] );
candidate( 5013, 'УНачальника', 6005, [['rr_resume_review','',4]] );
candidate( 5014, 'РезюмеПовторно', 6001, [['rr_resume_review','',6],['rr_resume_review','',2]] );
candidate( 5015, 'СтароеОжидание', 6001, [['rr_resume_review','',25]] );
candidate( 5016, 'ИнтервьюОтменено', 6001, [['rr_resume_review','',6],['rr_interview','cancelled',3]] );

// Почта стенда: перехватчик sm_dev/mail_catcher.py на компьютере разработчика.
save( 'mail_provider', 'sm_dev', { name: 'Перехватчик стенда', type_id: 'smtp', server_address: 'host.docker.internal:1025', auth_not_required: true, is_active: true } ).Save();
save( 'external_account', 4001, { name: 'Перехватчик стенда', type_id: 'smtp', mail_provider_id: 'sm_dev', is_active: true, is_default_for_mail_sending: true } ).Save();
acc = OpenDoc( 'x-db-obj://data/external_account/4001.xml' );
acc.TopElem.default_sender.address = 'e-staff@example.test';
acc.Save();

settingsDoc = sm_reminders_settings.Doc;
sm_reminders_settings.customer_wdays_num = 2;
sm_reminders_settings.supervisor_wdays_num = 4;
sm_reminders_settings.recruiter_wdays_num = 6;
sm_reminders_settings.start_date = wdaysAgo( 20 );
settingsDoc.Save();

for ( c in XQuery( 'for $elem in candidates where $elem/id < 6000 order by $elem/id return $elem' ) )
	out += c.id + ' ' + c.lastname + ' ' + c.state_id + ' active=' + c.spots[0].is_active + '\n';
