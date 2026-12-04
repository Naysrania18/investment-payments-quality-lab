package lab.payments;

import com.intuit.karate.junit5.Karate;

/** Runs every .feature file under src/test/resources/karate. */
class KarateTest {
    @Karate.Test
    Karate runAll() {
        return Karate.run("classpath:karate");
    }
}
