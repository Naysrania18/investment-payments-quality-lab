Feature: Login (PAY-101)

  Background:
    * url baseUrl

  @PAY-101
  Scenario: valid credentials return a JWT
    Given path 'auth', 'login'
    And request { username: 'alice', password: '#(password)' }
    When method post
    Then status 200
    And match header Content-Type contains 'application/json'
    And match response == { token: '#string', userId: 'user-alice' }
    And assert responseTime < 1000

  @PAY-101
  Scenario: wrong password is 401
    Given path 'auth', 'login'
    And request { username: 'alice', password: 'wrong' }
    When method post
    Then status 401
    And match response.error == 'INVALID_CREDENTIALS'
