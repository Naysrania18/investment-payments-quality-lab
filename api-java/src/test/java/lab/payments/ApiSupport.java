package lab.payments;

import static io.restassured.RestAssured.given;

import io.restassured.RestAssured;
import java.util.Map;
import java.util.UUID;

/** Shared setup for the REST Assured tests. Config comes from environment variables only. */
final class ApiSupport {
    static final String ALICE_ACCOUNT = "acc-alice-checking";
    static final String BOB_ACCOUNT = "acc-bob-checking";

    private ApiSupport() {}

    static void init() {
        RestAssured.baseURI = System.getenv().getOrDefault("BASE_URL", "http://localhost:3100");
    }

    static String password() {
        String pw = System.getenv("DEMO_PASSWORD");
        if (pw == null || pw.isBlank()) {
            throw new IllegalStateException("Set DEMO_PASSWORD (same value the app was started with)");
        }
        return pw;
    }

    static String loginAs(String username) {
        return given()
                .contentType("application/json")
                .body(Map.of("username", username, "password", password()))
                .post("/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .path("token");
    }

    static Map<String, Object> transfer(String from, String to, Object amountCents) {
        return Map.of("fromAccountId", from, "toAccountId", to, "amountCents", amountCents);
    }

    static String newKey() {
        return UUID.randomUUID().toString();
    }
}
