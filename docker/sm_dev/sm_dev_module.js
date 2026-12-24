function OnModuleStart()
{
	if ( UseLds )
		return;

	thread = new Thread;
	thread.EvalCode( 'sm_dev_lib.WatchScripts()' );
}
