package lab.payments;

import static io.restassured.RestAssured.given;
import static io.restassured.module.jsv.JsonSchemaValidator.matchesJsonSchemaInClasspath;
import static lab.payments.ApiSupport.*;
import static org.hamcrest.Matchers.*;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/**
 * The same key checks as the Playwright API tests, written with REST Assured (given / when / then).
 * Uses the seeded fake users alice and bob. Small amounts keep the tests independent of each other.
 */
class RestAssuredApiTest {

    @BeforeAll
    static void setUp() {
        ApiSupport.init();
    }

    @Test
    @Tag("PAY-101")
    void loginReturnsToken() {
        given().contentType("application/json")
                .body(java.util.Map.of("username", "alice", "password", password()))
                .when().post("/auth/login")
                .then()
                .statusCode(200)
                .contentType("application/json")
                .time(lessThan(1000L))
                .body("token", not(emptyString()))
                .body("userId", equalTo("user-alice"));
    }

    @Test
    @Tag("PAY-101")
    void wrongPasswordIs401() {
        given().contentType("application/json")
                .body(java.util.Map.of("username", "alice", "password", "wrong"))
                .when().post("/auth/login")
                .then().statusCode(401).body("error", equalTo("INVALID_CREDENTIALS"));
    }

    @Test
    @Tag("PAY-102")
    void ownerReadsAccountAndSchemaMatches() {
        given().header("Authorization", "Bearer " + loginAs("alice"))
                .when().get("/accounts/" + ALICE_ACCOUNT)
                .then()
                .statusCode(200)
                .body(matchesJsonSchemaInClasspath("schemas/account.json"))
                .body("ownerId", equalTo("user-alice"));
    }

    @Test
    @Tag("PAY-103")
    void noTokenIs401() {
        given().when().get("/accounts/" + ALICE_ACCOUNT).then().statusCode(401);
    }

    @Test
    @Tag("PAY-103")
    void otherUsersAccountIs403() {
        // 401 = not authenticated, 403 = authenticated but not allowed
        given().header("Authorization", "Bearer " + loginAs("bob"))
                .when().get("/accounts/" + ALICE_ACCOUNT)
                .then().statusCode(403);
    }

    @Test
    @Tag("PAY-114")
    void duplicatePostWithSameKeyCreatesOneTransfer() {
        String token = loginAs("alice");
        String key = newKey();
        int before = balance(token);

        String firstId = post(token, key, 100).statusCode(201)
                .body(matchesJsonSchemaInClasspath("schemas/transfer.json"))
                .body("status", equalTo("PENDING"))
                .extract().path("id");
        post(token, key, 100).statusCode(201)
                .header("Idempotent-Replay", "true")
                .body("id", equalTo(firstId)); // same transfer, not a new one

        org.junit.jupiter.api.Assertions.assertEquals(before - 100, balance(token), "debited exactly once");
    }

    @Test
    @Tag("PAY-114")
    void missingIdempotencyKeyIs400() {
        given().header("Authorization", "Bearer " + loginAs("alice"))
                .contentType("application/json")
                .body(transfer(ALICE_ACCOUNT, BOB_ACCOUNT, 100))
                .when().post("/transfers")
                .then().statusCode(400);
    }

    @Test
    @Tag("PAY-111")
    void insufficientFundsIs422() {
        post(loginAs("bob"), newKey(), 1_000_000_000L, BOB_ACCOUNT, ALICE_ACCOUNT)
                .statusCode(422)
                .body("error", equalTo("INSUFFICIENT_FUNDS"));
    }

    @Test
    @Tag("PAY-112")
    void floatAmountIs400() {
        post(loginAs("alice"), newKey(), 10.5).statusCode(400).body("error", equalTo("INVALID_AMOUNT"));
    }

    // ---- helpers ----
    private static int balance(String token) {
        return given().header("Authorization", "Bearer " + token)
                .get("/accounts/" + ALICE_ACCOUNT).then().statusCode(200).extract().path("balanceCents");
    }

    private static io.restassured.response.ValidatableResponse post(String token, String key, Object amount) {
        return post(token, key, amount, ALICE_ACCOUNT, BOB_ACCOUNT);
    }

    private static io.restassured.response.ValidatableResponse post(String token, String key, Object amount, String from, String to) {
        return given().header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", key)
                .contentType("application/json")
                .body(transfer(from, to, amount))
                .when().post("/transfers")
                .then();
    }
}
