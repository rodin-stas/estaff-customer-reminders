function OnModuleStart()
{
	AddSettingsSection();
}


function AddSettingsSection()
{
	doc = FetchDoc( '//base1/base1_view_global_settings.xml' );

	section = doc.TopElem.sections.AddChild();
	section.name = 'Напоминания заказчикам';
	section.holder = 'sm_reminders_settings';
	section.screen_form = '//sm_reminders/settings/sm_reminders_settings.xms';
}
