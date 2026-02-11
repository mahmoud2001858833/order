<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\DriverSubscription;
use App\Services\Firebase\FirebaseInstantNotificationService;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;


class CheckDriverSubscriptions extends Command
{
    protected $signature = 'subscriptions:check';
    protected $description = 'Check driver subscriptions for expiration and send notifications';

    protected $firebaseService;

    public function __construct(FirebaseInstantNotificationService $firebaseService)
    {
        parent::__construct();
        $this->firebaseService = $firebaseService;
    }

    public function handle()
    {
        $this->info('Starting subscription check...');

        // Handle expired subscriptions
        $this->handleExpiredSubscriptions();

        // Handle upcoming expirations (3 days or less)
        $this->handleUpcomingExpirations();

        $this->info('Subscription check completed.');

        return Command::SUCCESS;
    }

    private function handleExpiredSubscriptions()
    {
        $today = Carbon::today();

        $expiredSubscriptions = DriverSubscription::where('status', 'Active')
            ->whereDate('end_date', '<', $today)
            ->get();

        foreach ($expiredSubscriptions as $subscription) {
            try {
                // Update status to expired
                $subscription->update(['status' => 'Expired']);

                // Send expiration notification
                $this->sendExpirationNotification($subscription);

                Log::info("Subscription expired for driver: {$subscription->driver->user_id}");

            } catch (\Exception $e) {
                Log::error("Failed to process expired subscription for driver {$subscription->driver->user_id}: " . $e->getMessage());
            }
        }

        $this->info("Processed {$expiredSubscriptions->count()} expired subscriptions.");
    }

    private function handleUpcomingExpirations()
    {
        $today = Carbon::today();
        $threeDaysFromNow = $today->copy()->addDays(3);

        $upcomingSubscriptions = DriverSubscription::where('status', 'Active')
            ->whereDate('end_date', '<=', $threeDaysFromNow)
            ->whereDate('end_date', '>=', $today)
            ->get();

        foreach ($upcomingSubscriptions as $subscription) {
            try {
                $daysRemaining = $today->diffInDays(Carbon::parse($subscription->end_date));

                // Send notification for subscriptions expiring in 3 days or less
                $this->sendUpcomingExpirationNotification($subscription, $daysRemaining);

                Log::info("Sent expiration reminder for driver: {$subscription->driver->user_id}, days remaining: {$daysRemaining}");

            } catch (\Exception $e) {
                Log::error("Failed to send expiration reminder for driver {$subscription->driver->user_id}: " . $e->getMessage());
            }
        }

        $this->info("Sent reminders for {$upcomingSubscriptions->count()} upcoming expirations.");
    }

    private function sendExpirationNotification(DriverSubscription $subscription)
    {
        $driver = $subscription->driver;
        $driverName = $driver->user->name ?? 'Driver';

        $title_en = "Subscription Expired";
        $body_en = "Dear {$driverName}, your subscription has expired. Please renew to continue driving.";

        $title_ar = "انتهت صلاحية الاشتراك";
        $body_ar = "عزيزي {$driverName}، لقد انتهت صلاحية اشتراكك. يرجى التجديد لمواصلة القيادة.";

        $this->firebaseService->sendToUser(
            $driver->user_id,
            $title_en,
            $body_en,
            $title_ar,
            $body_ar,
            [
                'type' => 'subscription_expired',
                'subscription_id' => $subscription->id,
                'action' => 'renew_subscription'
            ]
        );
    }

    private function sendUpcomingExpirationNotification(DriverSubscription $subscription, $daysRemaining)
    {
        $driver = $subscription->driver;
        $driverName = $driver->user->name ?? 'Driver';
        $endDate = Carbon::parse($subscription->end_date)->format('Y-m-d');

        if ($daysRemaining === 0) {
            $title_en = "Subscription Expires Today";
            $body_en = "Dear {$driverName}, your subscription expires today. Please renew immediately.";

            $title_ar = "الاشتراك ينتهي اليوم";
            $body_ar = "عزيزي {$driverName}، اشتراكك ينتهي اليوم. يرجى التجديد فوراً.";
        } else {
            $title_en = "Subscription Expiring Soon";
            $body_en = "Dear {$driverName}, your subscription expires in {$daysRemaining} day(s) on {$endDate}. Please renew.";

            $title_ar = "الاشتراك على وشك الانتهاء";
            $body_ar = "عزيزي {$driverName}، اشتراكك سينتهي خلال {$daysRemaining} يوم(أيام) في {$endDate}. يرجى التجديد.";
        }

        $this->firebaseService->sendToUser(
            $driver->user_id,
            $title_en,
            $body_en,
            $title_ar,
            $body_ar,
            [
                'type' => 'subscription_reminder',
                'subscription_id' => $subscription->id,
                'days_remaining' => $daysRemaining,
                'end_date' => $endDate,
                'action' => 'renew_subscription'
            ]
        );
    }
}
