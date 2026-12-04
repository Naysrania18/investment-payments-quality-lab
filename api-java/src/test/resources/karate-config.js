// Runs before every feature. Config comes from environment variables only.
function fn() {
  var env = java.lang.System.getenv();
  var baseUrl = env.get('BASE_URL') || 'http://localhost:3100';
  var password = env.get('DEMO_PASSWORD');
  if (!password) {
    throw 'Set DEMO_PASSWORD (same value the app was started with)';
  }
  karate.configure('connectTimeout', 5000);
  karate.configure('readTimeout', 10000);
  return { baseUrl: baseUrl, password: password, aliceAccount: 'acc-alice-checking', bobAccount: 'acc-bob-checking' };
}
