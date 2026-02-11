
<?php
echo $sessionId;
?>
<html>
<head>

    <title>Trip Payment</title>
    <script src="https://test-network.mtf.gateway.mastercard.com/checkout/version/100/checkout.js"
            data-error="errorCallback"
            data-cancel="cancelCallback">
    </script>
    <script type="text/javascript">
        function errorCallback(error) {
            console.error('Payment error:', error);
            alert('Payment failed: ' + JSON.stringify(error));
        }

        function cancelCallback() {
            console.log('Payment cancelled by user');
            alert('Payment was cancelled');
        }
        // Initialize Checkout with the session ID
        Checkout.configure({
            session: {
                id: "{{ $sessionId }}"
            },
          
        });
    </script>
</head>
<body>
    <h1>Pay for Trip #{{ $tripId }}</h1>
    <button onclick="Checkout.showPaymentPage();">Pay Now</button>
</body>
</html>
