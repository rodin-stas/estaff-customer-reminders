// Время поиска ожиданий, если учитывать события за последние 90 дней и за три года.
origDate = sm_reminders_settings.start_date.Value;
for ( days in [90, 1100] )
{
	sm_reminders_settings.start_date = DateOffset( CurDate, 0 - days * 86400 );
	for ( i = 0; i < 2; i++ )
	{
		ticks = GetCurTicks();
		found = sm_reminders_lib.FindWaits();
		out += days + ' days: waits ' + found.waits.length + ', skipped ' + EncodeJson( found.skipped ) + ', ms ' + ( GetCurTicks() - ticks ) + '\n';
	}
}
sm_reminders_settings.start_date = origDate;
