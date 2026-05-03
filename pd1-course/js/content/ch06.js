/**
 * Chapter 6 — Apex Programming Basics
 */
window.PD_CH06 = {
  id: "ch06",
  num: 6,
  title: "Apex Programming Basics",
  summary: "Syntax, primitive types, collections, classes, SOQL/SOSL, and DML — the developer's bread and butter.",
  color: "#0176d3",
  tag: "PD1",
  pages: [
    {
      title: "Apex Syntax & Primitive Types",
      summary: "Static, strongly-typed, Java-like — and tightly coupled to the Salesforce database.",
      body: () => `
        ${PD.section("What is Apex?", `
          <p>Apex is a strongly-typed, object-oriented language that compiles to bytecode running
          on the Lightning Platform. It's syntactically Java-like, runs server-side, and has
          first-class language support for SOQL, SOSL, and DML.</p>
          ${PD.concepts([
            { title: "Strongly typed", desc: "Every variable has a compile-time type." },
            { title: "Case-insensitive", desc: "<code>Account</code> == <code>ACCOUNT</code>. Strings are case-sensitive though." },
            { title: "Compiled & cached", desc: "Compiled when saved; runs in the multitenant runtime." },
            { title: "Governor-limited", desc: "Strict per-transaction quotas." }
          ])}
        `)}

        ${PD.section("Primitive types", `
          ${PD.code(
`Integer count = 5;            // 32-bit
Long bigCount = 9000000000L;
Double price = 99.95;
Decimal preciseAmt = 1234.5678; // arbitrary precision — for currency
String name = 'Acme';
Boolean isActive = true;
Date today = Date.today();
Datetime now = Datetime.now();
Time noon = Time.newInstance(12, 0, 0, 0);
Id contactId = '003xxxxxxxxxxxx';
Blob bin = Blob.valueOf('hello');`, { lang: "apex" })}
          ${PD.callout("tip", "Decimal vs Double",
            "Use <strong>Decimal</strong> for money. Doubles have rounding issues; Decimals don't.")}
        `)}

        ${PD.section("Operators & control flow", `
          ${PD.code(
`if (count > 0) { /* ... */ } else { /* ... */ }

for (Integer i = 0; i < 10; i++) { ... }
for (Account a : [SELECT Id FROM Account LIMIT 50]) { ... }   // SOQL for-loop

while (cond) { ... }
do { ... } while (cond);

switch on contact.LeadSource {
    when 'Web', 'Email' { /* digital */ }
    when 'Phone'        { /* outbound */ }
    when null           { /* unknown */ }
    when else           { /* other  */ }
}`, { lang: "apex" })}
        `)}

        ${PD.section("Strings & dates", `
          ${PD.code(
`String full = first + ' ' + last;
Boolean has = full.contains('Smith');
String upper = full.toUpperCase();
List<String> parts = full.split(' ');

Date d = Date.newInstance(2026, 5, 3);
Integer days = Date.today().daysBetween(d);
Datetime in1Hr = Datetime.now().addHours(1);`, { lang: "apex" })}
        `, "green")}
      `
    },

    {
      title: "Collections — List, Set, Map",
      summary: "The three collection types and when to pick each. Bulk-safe code lives or dies here.",
      body: () => `
        ${PD.section("List<T> — ordered, allows duplicates", `
          ${PD.code(
`List<String> names = new List<String>{ 'a', 'b', 'c' };
names.add('d');
String first = names[0];
for (String n : names) System.debug(n);

// Lists are what triggers receive — Trigger.new is List<sObject>
List<Account> accounts = [SELECT Id, Name FROM Account LIMIT 200];`, { lang: "apex" })}
        `)}

        ${PD.section("Set<T> — unordered, unique", `
          ${PD.code(
`Set<Id> accountIds = new Set<Id>();
for (Contact c : Trigger.new) accountIds.add(c.AccountId);

// Use sets to bulk-fetch parents in one query
Map<Id, Account> parents = new Map<Id, Account>(
    [SELECT Id, Name FROM Account WHERE Id IN :accountIds]
);`, { lang: "apex" })}
          ${PD.callout("tip", "Set in SOQL bind",
            "Pass a <code>Set&lt;Id&gt;</code> to <code>WHERE Id IN :ids</code> — it expands to a single query, the cornerstone of bulkification.")}
        `, "purple")}

        ${PD.section("Map<K, V> — keyed lookup", `
          ${PD.code(
`Map<Id, Account> byId = new Map<Id, Account>(
    [SELECT Id, Name FROM Account]
);
Account a = byId.get(accountId);

// Group children under their parent
Map<Id, List<Contact>> contactsByAcc = new Map<Id, List<Contact>>();
for (Contact c : contacts) {
    if (!contactsByAcc.containsKey(c.AccountId))
        contactsByAcc.put(c.AccountId, new List<Contact>());
    contactsByAcc.get(c.AccountId).add(c);
}`, { lang: "apex" })}
        `)}

        ${PD.section("Picking the right collection", `
          ${PD.table(
            ["Need", "Use"],
            [
              ["Preserve insertion order, allow dupes", "List"],
              ["Membership test / dedupe", "Set"],
              ["Lookup by key", "Map"],
              ["Bulk-fetch parents in trigger", "Set + Map<Id, Parent>"],
              ["Iterate Trigger context", "Trigger.new (List), Trigger.oldMap (Map)"]
            ]
          )}
        `)}
      `
    },

    {
      title: "Classes, Methods & Properties",
      summary: "Defining your own types, encapsulation modifiers, properties, static vs instance, and exceptions.",
      body: () => `
        ${PD.section("Class structure", `
          ${PD.code(
`public with sharing class AccountService {

    // Static utility
    public static Decimal totalRevenue(Set<Id> accIds) {
        AggregateResult ar = [
            SELECT SUM(AnnualRevenue) total FROM Account WHERE Id IN :accIds
        ];
        return (Decimal) ar.get('total');
    }

    // Instance state + property
    public Account record { get; private set; }

    // Constructor
    public AccountService(Id accountId) {
        this.record = [SELECT Id, Name FROM Account WHERE Id = :accountId LIMIT 1];
    }

    // Method
    public void renameTo(String newName) {
        this.record.Name = newName;
        update this.record;
    }
}`, { lang: "apex", file: "AccountService.cls" })}
        `)}

        ${PD.section("Sharing keywords", `
          ${PD.table(
            ["Modifier", "Meaning"],
            [
              ["<code>with sharing</code>", "Enforce record-level sharing rules of the running user"],
              ["<code>without sharing</code>", "Bypass sharing — runs as system"],
              ["<code>inherited sharing</code>", "Use the caller's sharing context — preferred default"],
              ["(none)", "Defaults to without sharing only at top level — error-prone"]
            ]
          )}
          ${PD.callout("warn", "Always declare sharing",
            "Code without an explicit sharing modifier is a security review red flag. Use <strong>with sharing</strong> by default and <strong>inherited sharing</strong> for utility classes.")}
        `, "orange")}

        ${PD.section("Properties", `
          ${PD.code(
`public class Person {
    public String name { get; set; }                // auto-property
    public Integer age { get; private set; }        // read-only externally
    public String greeting {
        get { return 'Hello, ' + this.name; }       // computed
    }
}`, { lang: "apex" })}
        `)}

        ${PD.section("Exceptions", `
          ${PD.code(
`public class AppointmentException extends Exception {}

try {
    if (slot.IsBooked__c)
        throw new AppointmentException('Slot already booked');
    insert slot;
} catch (AppointmentException ex) {
    System.debug('Domain error: ' + ex.getMessage());
} catch (DmlException d) {
    for (Integer i = 0; i < d.getNumDml(); i++) {
        System.debug(d.getDmlMessage(i));
    }
}`, { lang: "apex" })}
        `)}
      `
    },

    {
      title: "SOQL & SOSL",
      summary: "Querying data with the Salesforce Object Query Language and the multi-object Search language.",
      body: () => `
        ${PD.section("SOQL basics", `
          ${PD.code(
`// Fetch fields
SELECT Id, Name, Industry FROM Account
WHERE Industry = 'Technology' AND AnnualRevenue > 1000000
ORDER BY Name LIMIT 50;

// Bind variables
Decimal min = 1000000;
List<Account> accts = [
    SELECT Id, Name FROM Account WHERE AnnualRevenue > :min
];

// Subquery (parent → child)
SELECT Id, Name, (SELECT Id, FirstName FROM Contacts) FROM Account;

// Parent traversal in fields
SELECT Id, Name, Account.Industry FROM Contact;`, { lang: "soql" })}
        `)}

        ${PD.section("Aggregate queries", `
          ${PD.code(
`// SUM, COUNT, AVG, MIN, MAX, GROUP BY
SELECT Industry, COUNT(Id) total, SUM(AnnualRevenue) totalRev
FROM Account GROUP BY Industry HAVING COUNT(Id) > 5;

// In Apex
List<AggregateResult> rows = [
    SELECT Industry ind, AVG(AnnualRevenue) avgRev FROM Account
    GROUP BY Industry
];
for (AggregateResult ar : rows) {
    System.debug(ar.get('ind') + ' = ' + ar.get('avgRev'));
}`, { lang: "soql" })}
        `, "green")}

        ${PD.section("Relationships", `
          ${PD.table(
            ["Pattern", "Syntax", "Limit"],
            [
              ["Child → Parent (custom)", "<code>SELECT Pet__r.Breed__c FROM Adoption__c</code>", "Up to 5 levels of parent"],
              ["Child → Parent (standard)", "<code>SELECT Account.Industry FROM Contact</code>", ""],
              ["Parent → Children (custom)", "<code>SELECT (SELECT Id FROM Pets__r) FROM Account</code>", "1 level subquery"],
              ["Parent → Children (standard)", "<code>SELECT (SELECT Id FROM Contacts) FROM Account</code>", ""]
            ]
          )}
          ${PD.callout("tip", "__c vs __r",
            "<strong>__c</strong> = field name. <strong>__r</strong> = relationship name. Use __r when traversing through the relationship.")}
        `)}

        ${PD.section("SOSL — search across multiple objects", `
          ${PD.code(
`// Search 'Acme' across multiple objects, returning relevant fields
List<List<SObject>> results = [
    FIND 'Acme' IN ALL FIELDS
    RETURNING Account(Id, Name), Contact(Id, Name, Email)
];
List<Account> accts = (List<Account>) results[0];
List<Contact> ctcts = (List<Contact>) results[1];`, { lang: "sosl" })}
          ${PD.callout("exam", "SOQL vs SOSL",
            "Use <strong>SOQL</strong> when you know the object and want specific records. Use <strong>SOSL</strong> when searching <em>text across multiple objects</em>.")}
        `, "purple")}

        ${PD.section("Governor limits to remember", `
          ${PD.table(
            ["Limit", "Per transaction"],
            [
              ["SOQL queries", "100"],
              ["SOQL rows", "50,000"],
              ["SOSL queries", "20"],
              ["DML statements", "150"],
              ["DML rows", "10,000"],
              ["Heap size", "6 MB sync / 12 MB async"],
              ["CPU time", "10s sync / 60s async"],
              ["Callouts", "100"]
            ]
          )}
        `)}
      `
    },

    {
      title: "DML — Inserting, Updating & Deleting",
      summary: "Statements vs Database methods, partial success, and the all-important bulk pattern.",
      body: () => `
        ${PD.section("DML statements (all-or-nothing)", `
          ${PD.code(
`Account a = new Account(Name = 'Acme');
insert a;          // INSERT

a.Industry = 'Technology';
update a;          // UPDATE

upsert a Account.External_Id__c;  // UPSERT on external id

delete a;          // DELETE
undelete a;        // UNDELETE (from Recycle Bin)`, { lang: "apex" })}
          ${PD.callout("warn", "All-or-nothing",
            "If even one row fails, the whole DML fails and a <code>DmlException</code> is thrown. The transaction is rolled back unless caught.")}
        `, "orange")}

        ${PD.section("Database methods (partial success)", `
          ${PD.code(
`Database.SaveResult[] results = Database.insert(accountList, false);
for (Database.SaveResult r : results) {
    if (!r.isSuccess()) {
        for (Database.Error e : r.getErrors()) {
            System.debug(e.getMessage() + ' on field ' + e.getFields());
        }
    }
}`, { lang: "apex" })}
          ${PD.callout("tip", "When to use which",
            "Use <strong>Database.method</strong> with <code>allOrNone = false</code> when you need to keep the good rows even if some fail (typical for batch & integrations).")}
        `)}

        ${PD.section("Bulk pattern — the golden rule", `
          ${PD.code(
`// ❌ BAD — DML inside a loop hits the 150 governor limit
for (Account a : accounts) {
    a.Active__c = true;
    update a;            // ← runs 150 times, each with overhead
}

// ✅ GOOD — single DML on the collection
List<Account> toUpdate = new List<Account>();
for (Account a : accounts) {
    a.Active__c = true;
    toUpdate.add(a);
}
update toUpdate;`, { lang: "apex" })}
        `, "green")}

        ${PD.section("DML and triggers — recursion", `
          <p>DML inside an after-trigger that updates the same object will cause the trigger
          to fire again. Always guard with a <strong>static recursion flag</strong>:</p>
          ${PD.code(
`public class TriggerHelper {
    public static Boolean alreadyRan = false;
}

trigger AccountTrigger on Account (after update) {
    if (TriggerHelper.alreadyRan) return;
    TriggerHelper.alreadyRan = true;
    // ... safe to do DML here
}`, { lang: "apex" })}
        `)}

        ${PD.quiz(
          "What's the maximum number of records you can update in a single Apex transaction?",
          ["150", "10,000", "50,000", "200"],
          1,
          "150 is the DML <em>statements</em> limit. <strong>10,000</strong> is the DML <em>rows</em> limit. 200 is the trigger batch size, 50,000 is SOQL row limit."
        )}
      `
    }
  ]
};
