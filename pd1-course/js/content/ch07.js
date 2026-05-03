/**
 * Chapter 7 — Apex Triggers
 */
window.PD_CH07 = {
  id: "ch07",
  num: 7,
  title: "Apex Triggers",
  summary: "Trigger syntax, context variables, the seven trigger events, bulk-safe patterns, and the trigger-handler framework.",
  color: "#16325c",
  tag: "PD1",
  pages: [
    {
      title: "Trigger Anatomy",
      summary: "How a trigger is declared, when it fires, and the context variables you'll use every day.",
      body: () => `
        ${PD.section("The basic shape", `
          ${PD.code(
`trigger AccountTrigger on Account (
    before insert, before update, before delete,
    after insert,  after update,  after delete, after undelete
) {
    if (Trigger.isBefore && Trigger.isInsert) {
        // before insert logic
    }
    if (Trigger.isAfter && Trigger.isUpdate) {
        // after update logic
    }
}`, { lang: "apex", file: "AccountTrigger.trigger" })}
        `)}

        ${PD.section("The 7 trigger events", `
          ${PD.flowDiagram(
            [
              { id: "bi", label: "before insert", x: 130, y: 80, w: 160 },
              { id: "bu", label: "before update", x: 320, y: 80, w: 160 },
              { id: "bd", label: "before delete", x: 510, y: 80, w: 160 },
              { id: "ai", label: "after insert", x: 130, y: 200, w: 160 },
              { id: "au", label: "after update", x: 320, y: 200, w: 160 },
              { id: "ad", label: "after delete", x: 510, y: 200, w: 160 },
              { id: "ar", label: "after undelete", x: 320, y: 320, w: 180 }
            ],
            [],
            { width: 720, height: 420 }
          )}
          ${PD.callout("tip", "Choose before vs after",
            `<strong>Before</strong> = modify the record being saved (no DML cost).<br>
             <strong>After</strong> = create related records or read the assigned <code>Id</code>.`)}
        `)}

        ${PD.section("Context variables cheat sheet", `
          ${PD.table(
            ["Variable", "Type", "Available in"],
            [
              ["<code>Trigger.new</code>", "List&lt;sObject&gt;", "insert, update, undelete (read-only in after)"],
              ["<code>Trigger.old</code>", "List&lt;sObject&gt;", "update, delete"],
              ["<code>Trigger.newMap</code>", "Map&lt;Id, sObject&gt;", "after insert, *update, undelete"],
              ["<code>Trigger.oldMap</code>", "Map&lt;Id, sObject&gt;", "update, delete"],
              ["<code>Trigger.isInsert/Update/Delete/Undelete</code>", "Boolean", "all"],
              ["<code>Trigger.isBefore/isAfter</code>", "Boolean", "all"],
              ["<code>Trigger.isExecuting</code>", "Boolean", "true if running in a trigger"],
              ["<code>Trigger.size</code>", "Integer", "Records in the current batch"]
            ]
          )}
          ${PD.callout("warn", "Trigger.new is read-only after insert",
            "You can write to fields in <strong>before</strong> events. In <strong>after</strong> events, <code>Trigger.new</code> records are read-only because the records are already saved.")}
        `, "orange")}

        ${PD.section("Comparing old and new in update", `
          ${PD.code(
`for (Account a : Trigger.new) {
    Account oldA = Trigger.oldMap.get(a.Id);
    if (a.Industry != oldA.Industry) {
        // industry changed — react
    }
}`, { lang: "apex" })}
        `, "green")}
      `
    },

    {
      title: "Bulk-Safe Triggers",
      summary: "Why every trigger must handle 200 records in one shot — and how to do it without busting governor limits.",
      body: () => `
        ${PD.section("Triggers run on batches up to 200", `
          <p>The platform invokes your trigger with up to <strong>200 records</strong> per batch.
          A bulk insert of 10,000 rows triggers your code 50 times. Your code must handle that
          gracefully — single-record assumptions break instantly.</p>
        `)}

        ${PD.section("Anti-pattern — SOQL/DML inside loops", `
          ${PD.code(
`// ❌ BAD — 200 records × 1 SOQL = 200 queries → exceeds 100 limit
for (Contact c : Trigger.new) {
    Account a = [SELECT Industry FROM Account WHERE Id = :c.AccountId];
    c.Industry__c = a.Industry;
}`, { lang: "apex" })}
        `, "orange")}

        ${PD.section("The bulk pattern", `
          ${PD.code(
`// ✅ GOOD — gather IDs, one SOQL, map lookup, no DML in loop
Set<Id> accIds = new Set<Id>();
for (Contact c : Trigger.new) {
    if (c.AccountId != null) accIds.add(c.AccountId);
}
Map<Id, Account> accs = new Map<Id, Account>(
    [SELECT Id, Industry FROM Account WHERE Id IN :accIds]
);
for (Contact c : Trigger.new) {
    if (c.AccountId != null && accs.containsKey(c.AccountId)) {
        c.Industry__c = accs.get(c.AccountId).Industry;
    }
}`, { lang: "apex" })}
          ${PD.callout("tip", "The 3 rules",
            `1) Never SOQL/DML inside a loop. 2) Always operate on Trigger.new as a List.
             3) Build collections (Sets/Maps) up-front, then iterate.`)}
        `, "green")}

        ${PD.section("Use case — copy parent industry to children", `
          <p>When a Contact is inserted or updated with an AccountId, populate the
          <code>Industry__c</code> field from the parent Account.</p>
          ${PD.callout("usecase", "Choose the right event",
            "Use <strong>before insert / before update</strong> so the field is set before the record is saved — saves you from doing a separate update DML.")}
        `)}
      `
    },

    {
      title: "Trigger Handler Framework",
      summary: "One trigger per object, all logic in handler classes — the industry-standard pattern.",
      body: () => `
        ${PD.section("Why one trigger per object", `
          ${PD.ul([
            "Order of execution between triggers on the same object is <strong>undefined</strong>.",
            "Multiple triggers make recursion hard to debug.",
            "Hard to disable selectively without commenting code.",
            "Hard to test in isolation."
          ])}
          ${PD.callout("exam", "Best practice rule",
            "<strong>One trigger per object.</strong> All logic lives in a handler class invoked from that single trigger.")}
        `)}

        ${PD.section("The trigger (thin)", `
          ${PD.code(
`trigger AccountTrigger on Account (
    before insert, before update, before delete,
    after insert,  after update,  after delete, after undelete
) {
    new AccountTriggerHandler().run();
}`, { lang: "apex", file: "AccountTrigger.trigger" })}
        `)}

        ${PD.section("The handler (fat)", `
          ${PD.code(
`public with sharing class AccountTriggerHandler {
    public void run() {
        if (Trigger.isBefore) {
            if (Trigger.isInsert)  beforeInsert(Trigger.new);
            if (Trigger.isUpdate)  beforeUpdate(Trigger.new, Trigger.oldMap);
        } else if (Trigger.isAfter) {
            if (Trigger.isInsert)  afterInsert(Trigger.new);
            if (Trigger.isUpdate)  afterUpdate(Trigger.new, Trigger.oldMap);
        }
    }

    private void beforeInsert(List<Account> newAccts) {
        for (Account a : newAccts) {
            if (a.Industry == null) a.Industry = 'Other';
        }
    }
    private void beforeUpdate(List<Account> newAccts, Map<Id, Account> oldMap) {
        for (Account a : newAccts) {
            if (a.AnnualRevenue != oldMap.get(a.Id).AnnualRevenue) {
                a.Tier__c = a.AnnualRevenue >= 1000000 ? 'Gold' : 'Silver';
            }
        }
    }
    private void afterInsert(List<Account> newAccts)   { /* downstream side-effects */ }
    private void afterUpdate(List<Account> newAccts, Map<Id, Account> oldMap) { /* ... */ }
}`, { lang: "apex", file: "AccountTriggerHandler.cls" })}
        `, "purple")}

        ${PD.section("Recursion control", `
          ${PD.code(
`public class TriggerControl {
    public static Set<Id> processedIds = new Set<Id>();
}

// inside handler
List<Account> toProcess = new List<Account>();
for (Account a : Trigger.new) {
    if (!TriggerControl.processedIds.contains(a.Id)) {
        TriggerControl.processedIds.add(a.Id);
        toProcess.add(a);
    }
}
// ... operate only on toProcess`, { lang: "apex" })}
          ${PD.callout("tip", "Static lifetime",
            "Static variables in Apex live for the duration of the <strong>transaction</strong>, not the session. They reset on every new entry point.")}
        `)}
      `
    },

    {
      title: "Common Trigger Use Cases",
      summary: "Five battle-tested trigger patterns you'll see again and again.",
      body: () => `
        ${PD.section("1. Default field values", `
          ${PD.code(
`// before insert
for (Lead l : Trigger.new) {
    if (l.Status == null) l.Status = 'Open - Not Contacted';
    if (l.LeadSource == null) l.LeadSource = 'Web';
}`, { lang: "apex" })}
        `)}

        ${PD.section("2. Field-change auditing", `
          ${PD.code(
`// after update — log when Stage moves to Closed Won
List<Audit_Log__c> logs = new List<Audit_Log__c>();
for (Opportunity opp : Trigger.new) {
    Opportunity old = Trigger.oldMap.get(opp.Id);
    if (opp.StageName == 'Closed Won' && old.StageName != 'Closed Won') {
        logs.add(new Audit_Log__c(
            Opportunity__c = opp.Id,
            Event__c = 'Closed Won',
            Logged_At__c = Datetime.now()
        ));
    }
}
if (!logs.isEmpty()) insert logs;`, { lang: "apex" })}
        `)}

        ${PD.section("3. Cascade fields to children", `
          ${PD.code(
`// after update on Account — sync Industry to related Contacts
Map<Id, String> changes = new Map<Id, String>();
for (Account a : Trigger.new) {
    if (a.Industry != Trigger.oldMap.get(a.Id).Industry) {
        changes.put(a.Id, a.Industry);
    }
}
if (changes.isEmpty()) return;

List<Contact> toUpd = [
    SELECT Id, AccountId, Industry__c FROM Contact
    WHERE AccountId IN :changes.keySet()
];
for (Contact c : toUpd) c.Industry__c = changes.get(c.AccountId);
update toUpd;`, { lang: "apex" })}
        `, "green")}

        ${PD.section("4. Validation that needs cross-record context", `
          ${PD.code(
`// before insert — prevent more than 5 contacts per account in one batch
Map<Id, Integer> counts = new Map<Id, Integer>();
for (Contact c : Trigger.new) {
    counts.put(c.AccountId, (counts.get(c.AccountId) == null ? 0 : counts.get(c.AccountId)) + 1);
}
for (Contact c : Trigger.new) {
    if (counts.get(c.AccountId) > 5) {
        c.addError('Cannot insert more than 5 contacts per account at once.');
    }
}`, { lang: "apex" })}
        `, "orange")}

        ${PD.section("5. Roll-up substitute for Lookup", `
          ${PD.code(
`// after insert/update/delete on Donation__c (lookup to Account)
Set<Id> accIds = new Set<Id>();
if (Trigger.isInsert || Trigger.isUpdate) {
    for (Donation__c d : Trigger.new) accIds.add(d.Account__c);
}
if (Trigger.isUpdate || Trigger.isDelete) {
    for (Donation__c d : Trigger.old) accIds.add(d.Account__c);
}

Map<Id, Decimal> totals = new Map<Id, Decimal>();
for (AggregateResult ar : [
    SELECT Account__c acc, SUM(Amount__c) total FROM Donation__c
    WHERE Account__c IN :accIds GROUP BY Account__c
]) {
    totals.put((Id) ar.get('acc'), (Decimal) ar.get('total'));
}

List<Account> updates = new List<Account>();
for (Id accId : accIds) {
    updates.add(new Account(
        Id = accId,
        Total_Donations__c = totals.containsKey(accId) ? totals.get(accId) : 0
    ));
}
update updates;`, { lang: "apex" })}
        `, "purple")}

        ${PD.callout("exam", "What gets tested",
          "PD1 trigger questions usually check: (1) which event to use, (2) bulk-safety, (3) order of execution between trigger phases, and (4) recursion prevention.")}
      `
    }
  ]
};
