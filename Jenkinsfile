// Jenkins equivalent of the GitHub Actions workflows.
//   SUITE=smoke      -> what runs on every PR
//   SUITE=regression -> the full nightly run
// Needs: Docker on the agent, the "HTML Publisher" + "JUnit" plugins, and two "Secret text" credentials
// with IDs jwt-secret and demo-password. Secrets reach the tests ONLY as environment variables.
pipeline {
  agent { docker { image 'mcr.microsoft.com/playwright:v1.65.2-noble' } } // browsers + Node already installed

  parameters {
    choice(name: 'SUITE', choices: ['smoke', 'regression'], description: 'smoke = @smoke only, regression = everything')
  }

  triggers {
    cron(env.BRANCH_NAME == 'main' ? '0 3 * * *' : '') // nightly on main only
  }

  options {
    timeout(time: 30, unit: 'MINUTES')
    timestamps()
  }

  environment {
    CI = 'true'
  }

  stages {
    stage('Install') {
      steps { sh 'npm ci' }
    }

    stage('Static checks') {
      steps {
        sh 'npm run lint'
        sh 'npm run typecheck'
        // gitleaks must be installed on the agent (or run it as a separate container stage)
        sh 'gitleaks detect --source . --no-banner || true'
      }
    }

    stage('Tests') {
      steps {
        withCredentials([
          string(credentialsId: 'jwt-secret', variable: 'JWT_SECRET'),
          string(credentialsId: 'demo-password', variable: 'DEMO_PASSWORD')
        ]) {
          script {
            def grep = params.SUITE == 'smoke' ? '--grep @smoke' : ''
            sh "npx playwright test ${grep}"
          }
        }
      }
    }
  }

  post {
    always {
      junit allowEmptyResults: true, testResults: 'test-results/junit.xml'
      publishHTML(target: [
        reportDir: 'playwright-report', reportFiles: 'index.html',
        reportName: 'Playwright Report', keepAll: true, allowMissing: true, alwaysLinkToLastBuild: true
      ])
      archiveArtifacts artifacts: 'test-results/**', allowEmptyArchive: true
    }
  }
}
