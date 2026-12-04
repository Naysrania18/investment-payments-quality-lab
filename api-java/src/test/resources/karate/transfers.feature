Feature: Transfers (PAY-111, PAY-112, PAY-114)

  Background:
    * url baseUrl
    * def aliceToken = call read('classpath:karate/login-helper.feature') { user: 'alice' }
    * def bobToken = call read('classpath:karate/login-helper.feature') { user: 'bob' }
    * def newKey = function(){ return java.util.UUID.randomUUID().toString() }

  @PAY-114
  Scenario: duplicate POST with the same Idempotency-Key creates only one transfer
    * def key = newKey()
    * def body = { fromAccountId: '#(aliceAccount)', toAccountId: '#(bobAccount)', amountCents: 100 }

    Given path 'accounts', aliceAccount
    And header Authorization = 'Bearer ' + aliceToken.token
    When method get
    * def before = response.balanceCents

    Given path 'transfers'
    And header Authorization = 'Bearer ' + aliceToken.token
    And header Idempotency-Key = key
    And request body
    When method post
    Then status 201
    And match response == { id: '#string', fromAccountId: '#(aliceAccount)', toAccountId: '#(bobAccount)', amountCents: 100, status: 'PENDING', createdAt: '#string' }
    * def firstId = response.id

    Given path 'transfers'
    And header Authorization = 'Bearer ' + aliceToken.token
    And header Idempotency-Key = key
    And request body
    When method post
    Then status 201
    And match header Idempotent-Replay == 'true'
    And match response.id == firstId

    Given path 'accounts', aliceAccount
    And header Authorization = 'Bearer ' + aliceToken.token
    When method get
    Then match response.balanceCents == before - 100

  @PAY-114
  Scenario: missing Idempotency-Key is 400
    Given path 'transfers'
    And header Authorization = 'Bearer ' + aliceToken.token
    And request { fromAccountId: '#(aliceAccount)', toAccountId: '#(bobAccount)', amountCents: 100 }
    When method post
    Then status 400

  @PAY-111
  Scenario: insufficient funds is 422
    Given path 'transfers'
    And header Authorization = 'Bearer ' + bobToken.token
    And header Idempotency-Key = newKey()
    And request { fromAccountId: '#(bobAccount)', toAccountId: '#(aliceAccount)', amountCents: 1000000000 }
    When method post
    Then status 422
    And match response.error == 'INSUFFICIENT_FUNDS'

  @PAY-112
  Scenario Outline: invalid amount <label> is 400
    Given path 'transfers'
    And header Authorization = 'Bearer ' + aliceToken.token
    And header Idempotency-Key = newKey()
    And request { fromAccountId: '#(aliceAccount)', toAccountId: '#(bobAccount)', amountCents: <amount> }
    When method post
    Then status 400
    And match response.error == 'INVALID_AMOUNT'

    Examples:
      | label    | amount |
      | float    | 10.5   |
      | zero     | 0      |
      | negative | -1     |
