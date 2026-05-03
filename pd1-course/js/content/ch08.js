/**
 * Chapter 8 — Testing in Apex
 */
window.PD_CH08 = {
  id: "ch08",
  num: 8,
  title: "Testing in Apex",
  summary: "Why tests matter, the test class skeleton, test data factories, mocking, and the 75% coverage rule.",
  color: "#2e844a",
  tag: "PD1",
  pages: [
    {
      title: "Why & How Apex Tests Run",
      summary: "The 75% production deployment gate, isolated test data, and System.assert.",
      body: () => `
        ${PD.section("The 75% rule (and the rules around it)", `
          ${PD.ul([
            "<strong>Every Apex class & trigger</strong> deployed to production must contribute to ≥ 75% line coverage org-wide.",
            "<strong>All triggers</strong> must have at least one line of test coverage (>0%).",
            "<strong>Every test method must pass</strong> for the deployment to succeed.",
            "<code>System.assert</code> calls are encouraged — uncovered assertions will fail security review.",
            "Test classes themselves do <em>not</em> count toward coverage."
          ])}
          ${PD.callout("exam", "Coverage math",
            "Coverage = lines executed by tests ÷ total executable lines. Comments, declarations, and braces don't count.")}
        `)}

        ${PD.section("Test class skeleton", `
          ${PD.code(
`@IsTest
private class AccountServiceTest {

    @TestSetup
    static void setupData() {
        // Runs once before every @IsTest method in this class
        insert new Account(Name = 'Acme', AnnualRevenue = 2000000);
    }

    @IsTest
    static void shouldClassifyAsGold() {
        Account a = [SELECT Id, AnnualRevenue, Tier__c FROM Account LIMIT 1];

        Test.startTest();
        a.AnnualRevenue = 2500000;
        update a;
        Test.stopTest();

        a = [SELECT Tier__c FROM Account WHERE Id = :a.Id];
        System.assertEquals('Gold', a.Tier__c, 'Should be Gold above $1M');
    }
}`, { lang: "apex", file: "AccountServiceTest.cls" })}
        `)}

        ${PD.section("Test isolation", `
          ${PD.ul([
            "Test methods run in a <strong>separate transaction</strong> with no access to org data by default.",
            "Set <code>@IsTest(SeeAllData=true)</code> only as a last resort — fragile.",
            "Use <code>Test.loadData()</code> with a static resource CSV when needed.",
            "<code>@TestSetup</code> runs once and the data is shared across test methods."
          ])}
          ${PD.callout("warn", "SeeAllData is a smell",
            "Tests that depend on org data are flaky and can break when admins change settings. Always create your own data.")}
        `, "orange")}

        ${PD.section("Test.startTest / stopTest", `
          <p>This pair gives you a fresh batch of governor limits and forces async jobs (queued
          inside the block) to run synchronously when <code>stopTest()</code> returns.</p>
          ${PD.code(
`Test.startTest();
System.enqueueJob(new MyQueueable());
Test.stopTest();    // Queueable executes here, completing before this line returns
// Now you can assert on the side effects`, { lang: "apex" })}
        `, "green")}
      `
    },

    {
      title: "Assertions & Test Data",
      summary: "System.assert variants and the Test Data Factory pattern.",
      body: () => `
        ${PD.section("Assertions", `
          ${PD.code(
`System.assert(condition, 'message');                    // truthy
System.assertEquals(expected, actual, 'message');       // equality
System.assertNotEquals(notExpected, actual);
Assert.isTrue(condition, 'msg');                        // newer Assert class
Assert.isInstanceOfType(obj, MyType.class);
Assert.areEqual(expected, actual);
Assert.fail('should not reach');                        // explicit fail

// Negative test
try {
    serviceCallThatShouldThrow();
    System.assert(false, 'Expected exception');
} catch (MyAppException ex) {
    System.assertEquals('Expected message', ex.getMessage());
}`, { lang: "apex" })}
        `)}

        ${PD.section("Test Data Factory pattern", `
          <p>Centralize test record creation in one class so every test stays in sync with
          required fields and validation rules.</p>
          ${PD.code(
`@IsTest
public class TestDataFactory {

    public static Account makeAccount(String name) {
        return new Account(Name = name, AnnualRevenue = 100000);
    }

    public static List<Account> makeAccounts(Integer count) {
        List<Account> list = new List<Account>();
        for (Integer i = 0; i < count; i++) {
            list.add(makeAccount('Acct ' + i));
        }
        return list;
    }

    public static List<Contact> makeContactsForAccount(Account a, Integer count) {
        List<Contact> list = new List<Contact>();
        for (Integer i = 0; i < count; i++) {
            list.add(new Contact(LastName = 'C' + i, AccountId = a.Id));
        }
        return list;
    }
}`, { lang: "apex", file: "TestDataFactory.cls" })}
          ${PD.callout("tip", "Always use a factory",
            "If a validation rule changes (e.g. Phone becomes required), you fix it in one place — the factory.")}
        `, "purple")}

        ${PD.section("Bulk test — required for triggers", `
          ${PD.code(
`@IsTest
static void shouldHandleBulk() {
    List<Account> accts = TestDataFactory.makeAccounts(200);
    Test.startTest();
    insert accts;
    Test.stopTest();
    System.assertEquals(200, [SELECT COUNT() FROM Account WHERE Name LIKE 'Acct %']);
}`, { lang: "apex" })}
        `, "green")}
      `
    },

    {
      title: "Mocking — Callouts, Stubs, Static",
      summary: "Test code that talks to external systems without making real callouts.",
      body: () => `
        ${PD.section("HTTP callout mocks", `
          <p>You cannot make a live HTTP callout from a test. Instead implement
          <code>HttpCalloutMock</code> and register it via <code>Test.setMock</code>.</p>
          ${PD.code(
`@IsTest
public class WeatherServiceMock implements HttpCalloutMock {
    public HttpResponse respond(HttpRequest req) {
        HttpResponse res = new HttpResponse();
        res.setHeader('Content-Type', 'application/json');
        res.setBody('{"temp": 72, "city": "Austin"}');
        res.setStatusCode(200);
        return res;
    }
}

@IsTest
static void shouldReturnTemperature() {
    Test.setMock(HttpCalloutMock.class, new WeatherServiceMock());

    Test.startTest();
    Integer temp = WeatherService.getTemperature('Austin');
    Test.stopTest();

    System.assertEquals(72, temp);
}`, { lang: "apex" })}
        `)}

        ${PD.section("Static resource mock for many fixtures", `
          ${PD.code(
`StaticResourceCalloutMock mock = new StaticResourceCalloutMock();
mock.setStaticResource('AccountListJson');   // upload your JSON as a static resource
mock.setStatusCode(200);
mock.setHeader('Content-Type', 'application/json');
Test.setMock(HttpCalloutMock.class, mock);`, { lang: "apex" })}
        `)}

        ${PD.section("Multi-mock — different responses per URL", `
          ${PD.code(
`Map<String, HttpCalloutMock> byEndpoint = new Map<String, HttpCalloutMock>{
    'callout:WeatherAPI/today'    => new TodayMock(),
    'callout:WeatherAPI/forecast' => new ForecastMock()
};
Test.setMock(HttpCalloutMock.class, new MultiRequestMock(byEndpoint));`, { lang: "apex" })}
        `, "green")}

        ${PD.section("PD2 preview — Stub API for non-callout mocks", `
          ${PD.callout("tip", "Heads-up",
            `The <strong>Stub API</strong> (<code>Test.createStub</code>) lets you mock <em>any</em>
             Apex interface, not just callouts. We dive deep in Chapter 11 (PD2 concepts).`)}
        `, "purple")}
      `
    },

    {
      title: "Coverage, Best Practices & Common Failures",
      summary: "What gets tested, what to skip, and the most common reasons tests fail at deploy.",
      body: () => `
        ${PD.section("Coverage best practices", `
          ${PD.ul([
            "Aim for <strong>90%+</strong> in real projects, not the bare minimum 75%.",
            "Test the <strong>positive path</strong>, the <strong>negative path</strong>, and <strong>bulk</strong> (200 records).",
            "Cover error branches by injecting failing data (e.g. null required field).",
            "Don't write meaningless tests that only pad coverage — assert real behavior.",
            "Run all tests locally in a sandbox before deploying."
          ])}
        `)}

        ${PD.section("Anti-patterns", `
          ${PD.callout("danger", "Bad",
            `Tests with no <code>System.assert</code> — they pad coverage but verify nothing.
             Salesforce security review will reject this.`)}
          ${PD.callout("danger", "Worse",
            `<code>SeeAllData=true</code> on top of business-critical logic. Tests will pass on
             your dev org and fail in customer orgs.`)}
        `, "orange")}

        ${PD.section("Common deploy-time failures", `
          ${PD.table(
            ["Symptom", "Likely cause"],
            [
              ["Coverage falls below 75%", "Existing class lost coverage due to refactor"],
              ["MIXED_DML_OPERATION", "DML on Setup + non-Setup objects in the same transaction; use <code>System.runAs</code>"],
              ["UNABLE_TO_LOCK_ROW", "Concurrent updates to same parent (esp. with rollups)"],
              ["LimitException: Too many SOQL queries", "SOQL inside a loop or recursion"],
              ["Missing required field", "Test data factory not updated after a new validation rule"]
            ]
          )}
        `)}

        ${PD.section("System.runAs — privilege switching", `
          ${PD.code(
`User u = [SELECT Id FROM User WHERE Profile.Name = 'Standard User' LIMIT 1];
System.runAs(u) {
    // code here runs with that user's record-level access
    Test.startTest();
    new MyService().doRestrictedThing();
    Test.stopTest();
}`, { lang: "apex" })}
          ${PD.callout("tip", "When to use",
            `Use <code>System.runAs</code> to test sharing rules, profile permissions, and to
             work around the <strong>Mixed DML</strong> error (User + Account in same TX).`)}
        `, "purple")}

        ${PD.quiz(
          "Your trigger has 100% line coverage but the deployment still fails. What's the most likely missing piece?",
          [
            "You need 90% coverage for production",
            "You need at least one System.assert / Assert call",
            "Tests must run in @TestSetup",
            "Bulk insert is mandatory in every test"
          ],
          1,
          "Modern best practice and many security reviews require <strong>at least one assertion</strong> per test method. Coverage without assertions is rejected."
        )}
      `
    }
  ]
};
