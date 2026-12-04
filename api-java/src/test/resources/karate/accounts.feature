Feature: Account access (PAY-102, PAY-103)

  Background:
    * url baseUrl
    * def aliceToken = call read('classpath:karate/login-helper.feature') { user: 'alice' }
    * def bobToken = call read('classpath:karate/login-helper.feature') { user: 'bob' }

  @PAY-102
  Scenario: owner reads own account, fields and types match the schema
    Given path 'accounts', aliceAccount
    And header Authorization = 'Bearer ' + aliceToken.token
    When method get
    Then status 200
    And match response == { id: '#string', ownerId: 'user-alice', name: '#string', balanceCents: '#number', currency: 'USD' }
    And match response.balanceCents == '#? _ >= 0 && _ % 1 == 0'

  @PAY-103
  Scenario: no token is 401
    Given path 'accounts', aliceAccount
    When method get
    Then status 401

  @PAY-103
  Scenario: another user's account is 403 (not 401)
    Given path 'accounts', aliceAccount
    And header Authorization = 'Bearer ' + bobToken.token
    When method get
    Then status 403
