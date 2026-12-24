function OnModuleInit()
{
	if ( UseLds )
		return;

	lib_voc.init_voc_std_data( agents, OpenDoc( 'agent/sm_reminders_std_agents.xml' ).TopElem );
	ui2_template_server_lib.RegisterUiTemplateFile( '//sm_reminders/list/LIST.sm_reminder_waits.xmu' );
}


function OnModuleStart()
{
	AddSettingsSection();

	if ( UseLds )
		return;

	// Расписание по умолчанию. Если администратор менял задачу, его расписание не трогаем.
	agent = GetForeignElem( agents, 'sm_reminders' );
	if ( ! agent.was_customized )
		lib_agent.EnsureAgentHasSchedule( 'sm_reminders', {time_entries:[{hour:9,minute:0}]} );
}


function AddSettingsSection()
{
	doc = FetchDoc( '//base1/base1_view_global_settings.xml' );

	section = doc.TopElem.sections.AddChild();
	section.name = 'Напоминания заказчикам';
	section.holder = 'sm_reminders_settings';
	section.screen_form = '//sm_reminders/settings/sm_reminders_settings.xms';
}
