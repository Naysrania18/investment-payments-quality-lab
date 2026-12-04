@ignore
Feature: reusable login (called from other features, not run on its own)

  Scenario:
    Given url baseUrl
    And path 'auth', 'login'
    And request { username: '#(user)', password: '#(password)' }
    When method post
    Then status 200
    * def token = response.token
