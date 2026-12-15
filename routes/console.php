<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('taskflow:process-overdue')->everyFifteenMinutes();
