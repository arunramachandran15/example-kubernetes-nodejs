/**
 * Chapter 1 — Salesforce Fundamentals
 * The platform, multitenancy, MVC, editions, the Setup menu and AppExchange.
 */
window.PD_CH01 = {
  id: "ch01",
  num: 1,
  title: "Salesforce Fundamentals",
  summary: "How the Salesforce platform is structured, what 'multitenant' really means, the MVC pattern, editions, licenses, and how to navigate Setup.",
  color: "#0176d3",
  tag: "PD1",
  pages: [
    {
      title: "What is Salesforce?",
      summary: "A high-level tour of the platform, its core clouds, and why it dominates the CRM market.",
      body: () => `
        ${PD.section("Big-picture overview", `
          <p>Salesforce is a cloud-based customer relationship management (CRM) platform that
          provides a unified data model, declarative configuration tools, and a programmable
          runtime (Apex + Lightning) — all delivered as software-as-a-service.</p>
          <p>Developers build on the <strong>Lightning Platform</strong> (formerly Force.com),
          which provides metadata-driven object storage, security, automation, and UI rendering
          out of the box.</p>
          ${PD.concepts([
            { title: "Sales Cloud", desc: "Lead → Opportunity → Account/Contact pipeline; forecasting & quoting." },
            { title: "Service Cloud", desc: "Cases, omni-channel routing, knowledge base, service console." },
            { title: "Marketing Cloud", desc: "Email, journeys, audience segmentation, mobile push." },
            { title: "Experience Cloud", desc: "External-facing portals & communities for partners & customers." },
            { title: "Commerce Cloud", desc: "B2B & B2C storefronts, cart, checkout, order management." },
            { title: "Platform", desc: "Custom apps with objects, flows, Apex, LWC — the focus of PD1." }
          ])}
        `)}

        ${PD.callout("usecase", "Real-world use case",
          `<p>Northern Trail Outfitters (the canonical Salesforce sample company) tracks every
          lead a sales rep receives, converts qualified leads into <em>Opportunities</em>, generates
          quotes, automates approval emails through Flow, and fulfills the order — all inside
          a single org. A developer customizes the data model, adds validation, and writes Apex
          triggers to keep external systems in sync.</p>`)}

        ${PD.section("Why developers care", `
          <ul>
            <li><strong>Metadata-driven</strong> — almost everything (objects, fields, layouts, classes)
              is stored as metadata that can be deployed across environments.</li>
            <li><strong>Built-in services</strong> — authentication, security, audit, search, integrations,
              and a relational DB are all pre-wired.</li>
            <li><strong>Polyglot UI</strong> — choose between point-and-click (Lightning App Builder,
              Flow Builder) or pro-code (Apex + Lightning Web Components).</li>
            <li><strong>Multi-tenant</strong> — the platform isolates customer data while sharing
              compute, which forces a unique programming model (governor limits).</li>
          </ul>
        `, "purple")}

        ${PD.callout("exam", "PD1 exam tip",
          `Questions often ask which cloud satisfies a business requirement. Memorize the
          <em>primary verb</em> of each cloud: Sell (Sales), Support (Service), Engage (Marketing),
          Connect (Experience), Sell-online (Commerce), Build (Platform).`)}
      `
    },

    {
      title: "Multitenant Architecture",
      summary: "How thousands of customers share the same physical infrastructure — and what it means for you as a developer.",
      body: () => `
        ${PD.section("One platform, many tenants", `
          <p>In a multitenant architecture, every Salesforce customer (called an <em>org</em>) shares
          the same servers, database engine, and code base. Data is logically separated by
          an internal <code class="inline-code">OrgID</code> column on every table.</p>

          ${PD.flowDiagram(
            [
              { id: "u1", label: "Org A users", x: 80, y: 80, kind: "start" },
              { id: "u2", label: "Org B users", x: 80, y: 180, kind: "start" },
              { id: "u3", label: "Org C users", x: 80, y: 280, kind: "start" },
              { id: "lb", label: "Load Balancer", x: 280, y: 180 },
              { id: "app", label: "Shared App Server", x: 460, y: 180 },
              { id: "db", label: "Shared Multi-tenant DB", x: 640, y: 180, kind: "end" }
            ],
            [
              { from: "u1", to: "lb" },
              { from: "u2", to: "lb" },
              { from: "u3", to: "lb" },
              { from: "lb", to: "app", animated: true },
              { from: "app", to: "db", animated: true }
            ],
            { width: 740, height: 360 }
          )}
        `)}

        ${PD.section("Consequences for developers", `
          ${PD.split(
            PD.callout("warn", "Governor limits",
              `Because resources are shared, Apex enforces strict limits per transaction:
               100 SOQL queries, 150 DML statements, 6 MB heap, 10s CPU. Hit any limit and
               the entire transaction is rolled back.`),
            PD.callout("tip", "Bulk-safe code",
              `Always write code that processes <strong>collections</strong>, never single records.
               Triggers receive <code class="inline-code">Trigger.new</code> — a List of up to 200 SObjects.`)
          )}
        `, "orange")}

        ${PD.section("Metadata vs. data", `
          <p>Salesforce separates <strong>metadata</strong> (object definitions, fields, layouts,
          classes, flows) from <strong>data</strong> (rows). Metadata is what you deploy;
          data is what you migrate.</p>
          ${PD.table(
            ["Aspect", "Metadata", "Data"],
            [
              ["Definition", "Schema and configuration", "Records inside objects"],
              ["Deployment tool", "Change Sets, SFDX, Metadata API", "Data Loader, Workbench, ETL"],
              ["Examples", "<code>Account.Industry__c</code> field, Apex class", "An <code>Account</code> row"],
              ["Versioned in source control?", "Yes (recommended)", "Usually no"]
            ]
          )}
        `)}

        ${PD.callout("exam", "Exam tip",
          `Multitenancy questions love the word <em>shared</em>. The <strong>infrastructure is
          shared</strong>, the <strong>data is logically isolated</strong> per org, and
          <strong>governor limits</strong> are the enforcement mechanism.`)}
      `
    },

    {
      title: "MVC Architecture in Salesforce",
      summary: "Model = sObjects, View = Lightning/Visualforce, Controller = Apex/Flow. How it actually wires together.",
      body: () => `
        ${PD.section("The MVC pattern", `
          <p>Salesforce follows the classic Model-View-Controller pattern. The platform provides
          all three layers, and you customize each one.</p>
          ${PD.concepts([
            { title: "Model", desc: "sObjects — Account, Contact, Custom__c. Fields, validation, relationships. Where data lives.", accent: "#0176d3" },
            { title: "View", desc: "Lightning Web Components, Aura, Visualforce, Flow screens, Page layouts.", accent: "#6f42c1" },
            { title: "Controller", desc: "Apex classes & triggers, Flow logic, Standard Controllers, LWC JavaScript.", accent: "#2e844a" }
          ])}
        `)}

        ${PD.section("How a record save flows through MVC", `
          ${PD.clickFlow([
            { label: "User clicks Save", detail: "View layer (Lightning) submits the record." },
            { label: "Controller invoked", detail: "Standard Save controller or Apex." },
            { label: "Validation rules run", detail: "Stops if any rule returns true." },
            { label: "Before triggers fire", detail: "Apex executes before the record is committed." },
            { label: "Record saved to DB", detail: "Model layer persists data." },
            { label: "After triggers fire", detail: "Apex with the now-saved record." },
            { label: "Workflow / Flow runs", detail: "Automation reacts to commit." },
            { label: "Response returned", detail: "View refreshes for the user." }
          ])}
        `)}

        ${PD.section("Tiny end-to-end example", `
          <p>Adding an <strong>Industry Tier</strong> picklist on Account that drives a UI badge.</p>
          <h3>1. Model — add the field</h3>
          ${PD.code(
`// Setup ▸ Object Manager ▸ Account ▸ Fields & Relationships ▸ New
// Field type: Picklist
// API name: Industry_Tier__c
// Values: Platinum, Gold, Silver`, { lang: "apex", file: "metadata.txt" })}

          <h3>2. Controller — Apex method</h3>
          ${PD.code(
`public with sharing class AccountTierService {
    @AuraEnabled(cacheable=true)
    public static String getTierBadge(Id accountId) {
        Account a = [
            SELECT Industry_Tier__c FROM Account
            WHERE Id = :accountId LIMIT 1
        ];
        return a.Industry_Tier__c;
    }
}`, { lang: "apex", file: "AccountTierService.cls" })}

          <h3>3. View — Lightning Web Component</h3>
          ${PD.code(
`import { LightningElement, api, wire } from 'lwc';
import getTierBadge from '@salesforce/apex/AccountTierService.getTierBadge';

export default class TierBadge extends LightningElement {
    @api recordId;
    @wire(getTierBadge, { accountId: '$recordId' }) tier;
}`, { lang: "javascript", file: "tierBadge.js" })}

          ${PD.code(
`<template>
    <template if:true={tier.data}>
        <span class={tier.data}>{tier.data}</span>
    </template>
</template>`, { lang: "html", file: "tierBadge.html" })}
        `, "green")}

        ${PD.callout("tip", "Mental model",
          `Whenever you see a feature, ask which MVC layer it belongs to. Validation Rule? Model.
           Page Layout? View. Apex Trigger? Controller. This single habit clarifies most platform
           questions.`)}
      `
    },

    {
      title: "Editions, Licenses & Setup",
      summary: "How orgs differ, what user licenses unlock, and the Setup menu skeleton you'll use every day.",
      body: () => `
        ${PD.section("Editions at a glance", `
          ${PD.table(
            ["Edition", "Audience", "Notable limits"],
            [
              ["<strong>Developer Edition</strong>", "Free for learning; you'll use this for the exam", "2 full users; production not allowed"],
              ["<strong>Professional</strong>", "Small teams", "No Apex/triggers (limited)"],
              ["<strong>Enterprise</strong>", "Mid-market — most common", "Full Apex; sandboxes"],
              ["<strong>Unlimited / Performance</strong>", "Large enterprises", "More storage, sandboxes, premier support"]
            ]
          )}
          ${PD.callout("tip", "Get a free org",
            `Sign up at <strong>developer.salesforce.com/signup</strong>. You'll get a Developer
             Edition org that supports every developer feature.`)}
        `)}

        ${PD.section("License vs. Profile vs. Permission Set", `
          <p>These three layers stack to determine what a user can do:</p>
          ${PD.flowDiagram(
            [
              { id: "lic", label: "User License", x: 120, y: 80, kind: "start" },
              { id: "prof", label: "Profile (1 per user)", x: 360, y: 80 },
              { id: "ps", label: "Permission Sets (many)", x: 600, y: 80 },
              { id: "user", label: "Effective access", x: 360, y: 220, kind: "end", w: 200 }
            ],
            [
              { from: "lic", to: "prof", label: "limits available perms" },
              { from: "prof", to: "ps", label: "+ extras" },
              { from: "prof", to: "user" },
              { from: "ps", to: "user" }
            ],
            { width: 740, height: 280 }
          )}
        `, "purple")}

        ${PD.section("Click-flow: navigating Setup", `
          ${PD.clickFlow([
            { label: "Click ⚙️ gear icon", detail: "Top right of any page." },
            { label: "Choose Setup", detail: "Opens the Setup menu in a new tab." },
            { label: "Use Quick Find", detail: "Type 'Object Manager' or any keyword." },
            { label: "Pin frequently-used pages", detail: "Click the 📌 next to a Quick Find result." }
          ])}
          ${PD.callout("tip", "Quick Find shortcut",
            `Press <span class="kbd">/</span> on any Setup page to focus the Quick Find box instantly.`)}
        `)}

        ${PD.section("AppExchange — the marketplace", `
          <p>The AppExchange is where ISVs publish managed packages. Installing a package adds
          metadata (objects, classes, layouts) into your org under a namespace prefix like
          <code class="inline-code">acme__</code>.</p>
          ${PD.callout("warn", "Managed package metadata is read-only",
            `You cannot edit Apex code or fields inside a managed package. You can only extend
             via subscriber-side classes, custom fields, and trigger handlers.`)}
        `, "orange")}

        ${PD.quiz(
          "A user has a profile that does NOT include 'View All Data'. Their permission set DOES include it. What is the effective permission?",
          ["No, profile wins", "Yes, permissions are additive", "Depends on role hierarchy", "Only for owned records"],
          1,
          "<strong>Permissions are additive.</strong> Profile + Permission Sets union together. There is no 'deny' override at this layer."
        )}
      `
    }
  ]
};
