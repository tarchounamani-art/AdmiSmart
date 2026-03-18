(async () => {
  try {
    const res = await fetch('http://localhost:3000/AdmiSmart/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'Test1',
        lastName: 'User',
        email: 'test1@test.com',
        password: 'abc123',
        phone: '1234567890',
      }),
    });

    console.log('status', res.status);
    console.log('body', await res.text());
  } catch (err) {
    console.error('error', err);
  }
})();
