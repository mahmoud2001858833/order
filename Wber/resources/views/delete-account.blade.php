<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Request Account Deletion - {{ config('app.name') }}</title>
    <style>
        body { font-family: Arial, sans-serif; background: #f8fafc; padding: 2rem; }
        .container { max-width: 700px; margin: auto; background: #fff; border-radius: 10px; padding: 2rem; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        h1 { color: #333; }
        p { line-height: 1.6; }
        form { margin-top: 1.5rem; }
        input, button { padding: 10px; width: 100%; margin-top: 10px; border-radius: 6px; border: 1px solid #ccc; }
        button { background: #1e40af; color: white; border: none; cursor: pointer; }
        .alert { background: #d1fae5; padding: 1rem; border-radius: 6px; color: #065f46; margin-bottom: 1rem; }
    </style>
</head>
<body>
    <div class="container">
        <h1>Request Account Deletion - {{ config('app.name') }}</h1>
        <p>This is the official account deletion page for <strong>{{ config('app.name') }}</strong> developed and managed by <strong>NCIT Solutions</strong>.</p>
        <p>If you would like to delete your {{ config('app.name') }} account and all associated data, please follow the instructions below or submit your email address to request manual deletion.</p>
        <ul>
            <li>Your {{ config('app.name') }} profile, ride history, and payment information will be permanently deleted.</li>
            <li>Some transaction records may be retained for up to 30 days as required by law or for fraud prevention.</li>
            <li>After deletion, your account and all associated data cannot be recovered.</li>
        </ul>

        @if(session('success'))
            <div class="alert">{{ session('success') }}</div>
        @endif

        <form method="POST" action="{{ route('delete.account.submit') }}">
            @csrf
            <label for="email">Enter your registered email address:</label>
            <input type="email" id="email" name="email" placeholder="you@example.com" required>
            <button type="submit">Submit Deletion Request</button>
        </form>

        <p style="margin-top: 1.5rem; font-size: 0.9rem; color: #555;">
            For any questions or assistance, please contact our support team at <a href="mailto:support@yourapp.com">support@dravo.com</a>.
        </p>
    </div>
    <div style="text-align: center; margin-top: 2rem; font-size: 0.8rem; color: #888;">
           © 2025 NCIT Solutions. All rights reserved. {{ config('app.name') }} is a product of NCIT Solutions.
    </div>
</body>
</html>
