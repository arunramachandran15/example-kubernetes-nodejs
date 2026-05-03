/**
 * Chapter 11 — Platform Developer 2 Concepts
 * Bonus chapter — gives a head start on PD2.
 */
window.PD_CH11 = {
  id: "ch11",
  num: 11,
  title: "Platform Developer 2 Concepts (Bonus)",
  summary: "Advanced topics that bridge PD1 to PD2: async Apex, integrations, advanced testing, performance, dynamic Apex, and design patterns.",
  color: "#ff9a3c",
  tag: "PD2",
  pages: [
    {
      title: "Asynchronous Apex",
      summary: "Future, Queueable, Batchable, Schedulable — when to use each.",
      body: () => `
        ${PD.section("Why go async?", `
          ${PD.ul([
            "Higher governor limits (e.g. 60s CPU vs 10s sync, 12 MB heap).",
            "Long-running work (callouts, large data jobs) without blocking the user.",
            "Avoid <em>Mixed DML</em> by separating Setup-object and standard DML."
          ])}
        `)}

        ${PD.section("The four async flavors", `
          ${PD.table(
            ["Type", "Trigger", "Best for"],
            [
              ["<code>@future</code>", "Static method call", "Fire-and-forget callouts. <strong>Legacy</strong>."],
              ["Queueable", "<code>System.enqueueJob()</code>", "Job chaining, complex types as state, replaces @future."],
              ["Batchable", "<code>Database.executeBatch()</code>", "Process millions of records in chunks."],
              ["Schedulable", "<code>System.schedule()</code> or UI", "Run on a cron schedule."]
            ]
          )}
        `)}

        ${PD.section("@future", `
          ${PD.code(
`public class EmailService {
    @future(callout=true)
    public static void notify(Set<Id> contactIds) {
        // runs in a separate transaction, async
    }
}`, { lang: "apex" })}
          ${PD.callout("warn", "@future restrictions",
            "Only primitive arguments. No return value. Cannot chain. Not recommended for new code — prefer <strong>Queueable</strong>.")}
        `, "orange")}

        ${PD.section("Queueable", `
          ${PD.code(
`public class CleanupJob implements Queueable, Database.AllowsCallouts {
    private List<Id> ids;
    public CleanupJob(List<Id> ids) { this.ids = ids; }

    public void execute(QueueableContext ctx) {
        delete [SELECT Id FROM Stale__c WHERE Id IN :ids];
        // chain another job
        if (moreToDo()) System.enqueueJob(new CleanupJob(nextBatch()));
    }
}

// kick it off
System.enqueueJob(new CleanupJob(myIds));`, { lang: "apex" })}
          ${PD.callout("tip", "Why Queueable wins",
            "Supports objects (not just primitives), returns a job Id, supports chaining, and works with <strong>Test.startTest/stopTest</strong>.")}
        `, "purple")}

        ${PD.section("Batchable", `
          ${PD.code(
`public class StaleAccountBatch implements Database.Batchable<sObject> {
    public Database.QueryLocator start(Database.BatchableContext ctx) {
        return Database.getQueryLocator(
            'SELECT Id, LastActivityDate FROM Account ' +
            'WHERE LastActivityDate < LAST_N_DAYS:365'
        );
    }
    public void execute(Database.BatchableContext ctx, List<Account> scope) {
        for (Account a : scope) a.Status__c = 'Stale';
        update scope;
    }
    public void finish(Database.BatchableContext ctx) {
        // notify, chain another batch, etc.
    }
}

// kick off, batch size 200
Database.executeBatch(new StaleAccountBatch(), 200);`, { lang: "apex" })}
          ${PD.callout("tip", "Use Batchable when",
            `You have > 50,000 records to process. <code>QueryLocator</code> can return up to 50M;
             <code>List&lt;sObject&gt; start()</code> is capped at 50,000.`)}
        `, "green")}

        ${PD.section("Schedulable", `
          ${PD.code(
`public class NightlyCleanup implements Schedulable {
    public void execute(SchedulableContext ctx) {
        Database.executeBatch(new StaleAccountBatch(), 200);
    }
}

// Schedule it
String cron = '0 0 2 * * ? *';   // every day at 2 AM
System.schedule('Nightly Cleanup', cron, new NightlyCleanup());`, { lang: "apex" })}
        `)}

        ${PD.section("Async limits cheat sheet", `
          ${PD.table(
            ["Limit", "Value"],
            [
              ["Concurrent batch jobs", "5 (queued, processing)"],
              ["Total batch jobs queued + active", "100"],
              ["Async Apex executions in 24h", "250,000 or 200 × user count"],
              ["Future calls per transaction", "50"],
              ["Heap size async", "12 MB"]
            ]
          )}
        `)}
      `
    },

    {
      title: "Integration — REST, SOAP, Platform Events",
      summary: "Inbound and outbound integration patterns and the named credentials that secure them.",
      body: () => `
        ${PD.section("Outbound — calling external APIs", `
          ${PD.code(
`public class WeatherService {
    public static Integer getTemperature(String city) {
        Http h = new Http();
        HttpRequest req = new HttpRequest();
        req.setEndpoint('callout:WeatherAPI/v1/today?city=' + EncodingUtil.urlEncode(city, 'UTF-8'));
        req.setMethod('GET');
        HttpResponse res = h.send(req);
        if (res.getStatusCode() != 200) throw new CalloutException(res.getBody());
        Map<String, Object> body = (Map<String, Object>) JSON.deserializeUntyped(res.getBody());
        return Integer.valueOf(body.get('temp'));
    }
}`, { lang: "apex" })}
          ${PD.callout("tip", "Named Credentials",
            "<code>callout:WeatherAPI</code> is a Named Credential. It stores the URL, auth (OAuth/Basic), and headers separately from code — never hardcode endpoints or secrets.")}
        `, "purple")}

        ${PD.section("Inbound — exposing an Apex REST endpoint", `
          ${PD.code(
`@RestResource(urlMapping='/accounts/*')
global class AccountRest {
    @HttpGet
    global static Account read() {
        Id accId = RestContext.request.requestURI.substringAfterLast('/');
        return [SELECT Id, Name, Industry FROM Account WHERE Id = :accId LIMIT 1];
    }
    @HttpPost
    global static Id create(String name) {
        Account a = new Account(Name = name);
        insert a;
        return a.Id;
    }
}`, { lang: "apex" })}
          <p>Reachable at <code class="inline-code">/services/apexrest/accounts/{id}</code>.
          Use <strong>Connected App</strong> + OAuth for external auth.</p>
        `, "green")}

        ${PD.section("Authentication mechanisms", `
          ${PD.concepts([
            { title: "OAuth 2.0 Web Server", desc: "User-agent flow with redirect URLs.", accent: "#0176d3" },
            { title: "JWT Bearer", desc: "Server-to-server via signed JWT. CI/CD friendly.", accent: "#6f42c1" },
            { title: "Named Credentials", desc: "Stored auth + endpoint per environment.", accent: "#2e844a" },
            { title: "Per-User Auth", desc: "Each Salesforce user authenticates downstream individually." }
          ])}
        `)}

        ${PD.section("Platform Events — pub/sub", `
          ${PD.code(
`// Define an event: Order_Placed__e with fields OrderId__c, Amount__c

// Publish from Apex
Order_Placed__e ev = new Order_Placed__e(OrderId__c = '801xxx', Amount__c = 999.99);
EventBus.publish(ev);

// Subscribe via Apex trigger
trigger OrderPlacedTrigger on Order_Placed__e (after insert) {
    for (Order_Placed__e e : Trigger.new) {
        // react asynchronously
    }
}`, { lang: "apex" })}
          ${PD.callout("tip", "When to use Platform Events",
            "Loosely coupled, durable, multi-subscriber broadcasts. Ideal for emitting domain events to other systems or to async Apex.")}
        `, "orange")}
      `
    },

    {
      title: "Advanced Testing — Stub API & DI",
      responseFromAssistant: true,
      summary: "Testing without DML: dependency injection, the Stub API, and assertion patterns.",
      body: () => `
        ${PD.section("Stub API — mock any interface", `
          ${PD.code(
`public interface IPaymentGateway {
    Boolean charge(Decimal amount, String currencyCode);
}

public class PaymentGatewayMock implements StubProvider {
    public Boolean expected;
    public Object handleMethodCall(
        Object stubbedObject, String methodName, Type returnType,
        List<Type> paramTypes, List<String> paramNames, List<Object> args
    ) {
        if (methodName == 'charge') return expected;
        return null;
    }
}

@IsTest
static void shouldRefundOnFail() {
    PaymentGatewayMock mock = new PaymentGatewayMock();
    mock.expected = false;
    IPaymentGateway gw = (IPaymentGateway) Test.createStub(IPaymentGateway.class, mock);

    OrderService svc = new OrderService(gw);   // injection
    Test.startTest();
    Boolean ok = svc.placeOrder(/*...*/);
    Test.stopTest();

    System.assertEquals(false, ok);
}`, { lang: "apex" })}
        `, "purple")}

        ${PD.section("Dependency Injection", `
          ${PD.code(
`public class OrderService {
    private IPaymentGateway gateway;
    public OrderService() { this(new StripeGateway()); }     // production default
    public OrderService(IPaymentGateway gw) { this.gateway = gw; } // test injection

    public Boolean placeOrder(Decimal amt) {
        return gateway.charge(amt, 'USD');
    }
}`, { lang: "apex" })}
          ${PD.callout("tip", "DI lets you test without callouts",
            "Inject a stub of the gateway interface and the test runs purely in memory — fast, isolated, deterministic.")}
        `)}

        ${PD.section("Assertion patterns", `
          ${PD.ul([
            "Arrange / Act / Assert structure — clear test storytelling.",
            "Use <code>Assert.areEqual</code> with a message — failure logs are gold during deploy.",
            "Test boundaries: 0 records, 1, 200 (bulk), 201 (extra batch), and known invalid input."
          ])}
        `, "green")}
      `
    },

    {
      title: "Performance & Governor Limits Mastery",
      summary: "Selective queries, indexes, custom indexes, query plan tool, and large-data-volume patterns.",
      body: () => `
        ${PD.section("Selective queries (the LDV problem)", `
          <p>A query is <strong>selective</strong> if a filter narrows results below specific
          thresholds. Non-selective queries on large objects throw runtime errors.</p>
          ${PD.table(
            ["Index type", "Selective if returns less than"],
            [
              ["Standard index", "30% of rows (≤ 1M rows)"],
              ["Custom index", "10% of rows (≤ 333K rows)"],
              ["Custom external ID", "10% of rows"]
            ]
          )}
          ${PD.callout("tip", "Query Plan tool",
            "In the Developer Console, prefix a SOQL query with <code>EXPLAIN</code> or use the Query Plan tool to see selectivity per filter combination.")}
        `)}

        ${PD.section("Skinny tables & big objects", `
          ${PD.ul([
            "<strong>Skinny tables</strong> — Salesforce-managed copy of a subset of fields, used for fast list-view & report queries on huge objects.",
            "<strong>Big Objects</strong> — for billions of rows of archive data; queried via SOQL <em>or</em> Async SOQL.",
            "Both require Salesforce Support involvement and careful design — they're PD2 territory."
          ])}
        `, "purple")}

        ${PD.section("Limit-friendly patterns", `
          ${PD.code(
`// 1. Use selective queries — avoid full-scan
List<Account> a = [SELECT Id FROM Account WHERE External_Id__c = :extId];

// 2. Defer when possible — async > sync
System.enqueueJob(new HeavyJob(ids));

// 3. Cache lookups in memory once
Map<Id, Account> byId = new Map<Id, Account>([SELECT Id, Industry FROM Account WHERE Id IN :setOfIds]);

// 4. Use Database.Stateful with batches when you need totals across batches
public class TotalingBatch implements Database.Batchable<sObject>, Database.Stateful {
    public Decimal runningTotal = 0;
    // ...
}`, { lang: "apex" })}
        `, "green")}

        ${PD.section("Heap-friendly tricks", `
          ${PD.ul([
            "Stream large fetches with SOQL for-loops: <code>for (Account a : [SELECT Id FROM Account])</code> — chunks of 200 are loaded.",
            "Avoid storing full objects when only the Id is needed.",
            "Clear local references after use: <code>list = null;</code> before continuing.",
            "Check usage live with <code>Limits.getHeapSize()</code> / <code>Limits.getCpuTime()</code>."
          ])}
        `)}

        ${PD.callout("exam", "PD2 favorite",
          `Selectivity, query plan, and the difference between Standard / Custom / External-ID
           indexes feature heavily on PD2. Memorize the 30% / 10% rules.`)}
      `
    },

    {
      title: "Dynamic Apex, Custom Metadata, Patterns",
      summary: "Metadata-driven Apex, Custom Metadata Types vs Custom Settings, and the trigger handler / domain layer pattern.",
      body: () => `
        ${PD.section("Dynamic SOQL & dynamic DML", `
          ${PD.code(
`String objectName = 'Account';
String fields = 'Id, Name, Industry';
String filter = 'AnnualRevenue > 1000000';
String soql = 'SELECT ' + fields + ' FROM ' + objectName + ' WHERE ' + filter + ' LIMIT 50';

List<sObject> results = Database.query(String.escapeSingleQuotes(soql));

// dynamic DML
sObject record = Schema.getGlobalDescribe().get(objectName).newSObject();
record.put('Name', 'Dynamic Co');
insert record;`, { lang: "apex" })}
          ${PD.callout("danger", "SOQL injection",
            "Always wrap user-supplied filters with <code>String.escapeSingleQuotes()</code> or use bind variables. Never concatenate raw input.")}
        `, "orange")}

        ${PD.section("Describe calls — schema introspection", `
          ${PD.code(
`Schema.DescribeSObjectResult d = Account.SObjectType.getDescribe();
System.debug(d.getLabel() + ' — fields: ' + d.fields.getMap().size());

for (Schema.SObjectField f : d.fields.getMap().values()) {
    Schema.DescribeFieldResult fd = f.getDescribe();
    if (fd.getType() == Schema.DisplayType.Picklist) {
        for (Schema.PicklistEntry e : fd.getPicklistValues())
            System.debug(e.getValue());
    }
}`, { lang: "apex" })}
        `)}

        ${PD.section("Custom Metadata vs Custom Settings", `
          ${PD.table(
            ["Aspect", "Custom Metadata Types (CMT)", "Custom Settings"],
            [
              ["Deployable via Change Sets / SFDX", "Yes — first-class metadata", "List type yes; Hierarchy data not"],
              ["Cached", "Yes (free reads)", "Yes"],
              ["Editable in production?", "Records yes; structure no", "Yes (data)"],
              ["Used for", "Application config, rule engines", "Per-user/org overrides, hierarchy fallback"],
              ["Modern recommendation", "<strong>Default choice</strong>", "Legacy / hierarchy-specific"]
            ]
          )}
          ${PD.code(
`// CMT lookup — no SOQL needed
Country_Tax__mdt usTax = Country_Tax__mdt.getInstance('US');
Decimal rate = usTax.Rate__c;`, { lang: "apex" })}
        `, "green")}

        ${PD.section("Apex design patterns", `
          ${PD.concepts([
            { title: "Trigger Handler", desc: "One trigger per object, all logic in handler classes.", accent: "#0176d3" },
            { title: "Service Layer", desc: "Business logic boundary, called by triggers and controllers.", accent: "#6f42c1" },
            { title: "Selector (FFLib)", desc: "Centralizes SOQL — keeps queries DRY and testable.", accent: "#2e844a" },
            { title: "Domain (FFLib)", desc: "Behavior tied to an SObject type, applied in bulk." },
            { title: "Repository / Unit of Work", desc: "Defers DML; commits in correct order across objects.", accent: "#ff9a3c" }
          ])}
          ${PD.callout("tip", "FFLib / Apex Common",
            "Salesforce's Apex Enterprise Patterns library (a.k.a. fflib) ships these patterns out of the box. Worth studying for PD2.")}
        `, "purple")}

        ${PD.section("PD1 → PD2 study path", `
          ${PD.ol([
            "Master <strong>async Apex</strong> (Queueable + Batchable) end-to-end.",
            "Build a real <strong>Lightning Web Component</strong> with @wire, imperative Apex, and LMS.",
            "Implement an <strong>integration</strong>: outbound callout + inbound REST + Named Credential.",
            "Practice <strong>governor-limit math</strong> on huge data volumes.",
            "Refactor a project to use <strong>Apex Enterprise Patterns</strong> (Selector, Domain, Service, UoW).",
            "Build CI with <strong>scratch orgs</strong> and the SF CLI."
          ])}
        `)}

        ${PD.callout("exam", "You've completed the course",
          "If you understand every chapter through PD2 concepts, you're ready not just for the PD1 exam, but to operate as a confident Salesforce developer. Practice on a Developer Edition org and build a portfolio app.")}
      `
    }
  ]
};
