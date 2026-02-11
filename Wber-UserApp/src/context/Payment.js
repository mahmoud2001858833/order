export const createPaymentIntent = async amount => {
  const response = await fetch(
    'https://your-domain.com/api/payment/create-intent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    },
  );

  const data = await response.json();
  return data.clientSecret;
};
