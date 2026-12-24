// Тот же код, что выполняет фоновая задача.
ticks = GetCurTicks();
try { sm_reminders_agent_lib.RunAgent(); } catch ( e ) { out += 'exception: ' + e + '\n'; }
out += 'ms: ' + ( GetCurTicks() - ticks );
