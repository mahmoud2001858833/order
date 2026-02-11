<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use App\Http\Middleware\AdminRoleMiddleware;
use Illuminate\Http\Request;
use Illuminate\Auth\AuthenticationException;
use App\Http\Middleware\SetLanguage;
use App\Http\Middleware\TrustProxies;
use Illuminate\Console\Scheduling\Schedule;
use App\Console\Commands\CheckDriverSubscriptions;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
         $middleware->alias([
            'admin' => AdminRoleMiddleware::class,
            'role' => \Spatie\Permission\Middleware\RoleMiddleware::class,
            'permission' => \Spatie\Permission\Middleware\PermissionMiddleware::class,
            'role_or_permission' => \Spatie\Permission\Middleware\RoleOrPermissionMiddleware::class,
            'language' => SetLanguage::class,
	 ]);
	 $middleware->append(TrustProxies::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {

    })
    ->withSchedule(function (Schedule $schedule) {
        $schedule->command(CheckDriverSubscriptions::class)->dailyAt('08:00');

    })->create();
