/**
 * Chapter 4 — Security Model
 */
window.PD_CH04 = {
  id: "ch04",
  num: 4,
  title: "Security & Sharing Model",
  summary: "Org-wide defaults, profiles, permission sets, role hierarchy, sharing rules, manual sharing, and field-level security.",
  color: "#ba0517",
  tag: "PD1",
  pages: [
    {
      title: "Layers of Security",
      summary: "The four-layer cake: org, object, record, field.",
      body: () => `
        ${PD.section("The four security layers", `
          ${PD.flowDiagram(
            [
              { id: "org", label: "Org access", x: 130, y: 60, w: 200, kind: "start" },
              { id: "obj", label: "Object permissions", x: 380, y: 60, w: 200 },
              { id: "rec", label: "Record access", x: 130, y: 200, w: 200 },
              { id: "fld", label: "Field-level security", x: 380, y: 200, w: 200, kind: "end" }
            ],
            [
              { from: "org", to: "obj", animated: true },
              { from: "obj", to: "rec" },
              { from: "rec", to: "fld" }
            ],
            { width: 640, height: 320 }
          )}
        `)}

        ${PD.section("The bouncer analogy", `
          ${PD.concepts([
            { title: "1. Org access", desc: "Login hours, IP ranges, MFA — can the user even get inside?", accent: "#0176d3" },
            { title: "2. Object access", desc: "Profiles & permission sets grant CRUD on object types.", accent: "#6f42c1" },
            { title: "3. Record access", desc: "OWD + sharing rules + role hierarchy decide WHICH rows.", accent: "#2e844a" },
            { title: "4. Field access", desc: "FLS hides specific columns even on visible records.", accent: "#ff9a3c" }
          ])}
          ${PD.callout("tip", "Order of evaluation",
            "Each layer can only restrict, not expand, the layer above. A user with no Read on Account never sees an Account record, no matter what sharing rules say.")}
        `)}
      `
    },

    {
      title: "Profiles vs Permission Sets",
      summary: "How object & system permissions stack across these two assignment vehicles.",
      body: () => `
        ${PD.section("Profile = baseline; Permission Set = bonus", `
          ${PD.table(
            ["Capability", "Profile", "Permission Set"],
            [
              ["How many per user?", "Exactly one", "Many"],
              ["Defaults page layout, record types", "Yes", "No"],
              ["Tab visibility, app visibility", "Yes", "Yes"],
              ["Object CRUD (Create/Read/Edit/Delete/View All/Modify All)", "Yes", "Yes"],
              ["System permissions (e.g. View Setup)", "Yes", "Yes"],
              ["Field-level security", "Yes", "Yes"],
              ["Best practice", "Minimal baseline", "Add granular features per user"]
            ]
          )}
        `)}

        ${PD.section("Permission Set Groups", `
          <p>Bundle multiple permission sets together and assign the group as one unit.
          Useful for role-like collections without coupling to a profile.</p>
          ${PD.callout("tip", "Modern best practice",
            `Use <strong>Minimum Access — Salesforce</strong> profile and grant everything else
             through Permission Sets / Groups. Salesforce is moving away from heavy profiles.`)}
        `, "green")}

        ${PD.section("Click-flow: Assign a permission set", `
          ${PD.clickFlow([
            { label: "Setup ▸ Permission Sets", detail: "Or open from a User record." },
            { label: "Pick the set ▸ Manage Assignments", detail: "" },
            { label: "Add Assignments", detail: "Multi-select users." },
            { label: "Assign", detail: "Effective immediately on next session." }
          ])}
        `)}
      `
    },

    {
      title: "Org-Wide Defaults & Sharing Model",
      summary: "OWD, role hierarchy, sharing rules, manual sharing, teams, territory — the full record-access stack.",
      body: () => `
        ${PD.section("Org-Wide Defaults (OWD)", `
          ${PD.table(
            ["OWD", "Meaning"],
            [
              ["Public Read/Write", "Everyone can edit any record."],
              ["Public Read Only", "Everyone can read; only owner & above hierarchy can edit."],
              ["Private", "Only owner & above hierarchy can read or edit."],
              ["Controlled by Parent", "Master-Detail children inherit parent's sharing."]
            ]
          )}
          ${PD.callout("warn", "Always start most restrictive",
            "Set OWD to Private and open up via sharing rules. Locking down later, after data is created, is much harder.")}
        `)}

        ${PD.section("How records become visible", `
          ${PD.flowDiagram(
            [
              { id: "own", label: "Owner", x: 100, y: 70, kind: "start" },
              { id: "hier", label: "Role Hierarchy (above owner)", x: 340, y: 70, w: 240 },
              { id: "sr", label: "Sharing Rules (criteria/owner)", x: 340, y: 180, w: 240 },
              { id: "ms", label: "Manual Sharing", x: 340, y: 290, w: 240 },
              { id: "team", label: "Teams (Account/Opp/Case)", x: 340, y: 400, w: 240 },
              { id: "apex", label: "Apex Sharing", x: 340, y: 510, w: 240 },
              { id: "user", label: "User sees record", x: 640, y: 290, kind: "end", w: 200 }
            ],
            [
              { from: "own", to: "hier" },
              { from: "hier", to: "user" },
              { from: "sr", to: "user" },
              { from: "ms", to: "user" },
              { from: "team", to: "user" },
              { from: "apex", to: "user" }
            ],
            { width: 880, height: 600 }
          )}
        `)}

        ${PD.section("Use case — Sales territory sharing", `
          <p>OWD on Opportunity is Private. The North America territory needs to read all
          opportunities in their region. Solution: an <strong>Owner-based sharing rule</strong>
          sharing North-America-owned opps with the North America Sales <em>Public Group</em>.</p>
        `, "green")}

        ${PD.section("Apex sharing", `
          ${PD.code(
`Account_Share share = new Account_Share();
share.ParentId = accountId;
share.UserOrGroupId = groupId;
share.AccessLevel = 'Edit';
share.RowCause = Schema.Account_Share.RowCause.Manual;
insert share;`, { lang: "apex", file: "Manual share via Apex" })}
          ${PD.callout("tip", "Custom row causes",
            "Custom Apex sharing reasons live on a custom object's <code>__Share</code> table. Define one to make Apex-managed shares survive owner changes.")}
        `, "purple")}

        ${PD.quiz(
          "OWD on Opportunity is Private. A user is below the owner in the role hierarchy. Without any other sharing, can they see the record?",
          ["Yes", "No", "Only if same profile", "Only via View All Data"],
          1,
          "Role hierarchy grants access <strong>upward</strong> (managers see subordinate records). Below the owner sees nothing unless sharing rules grant access."
        )}
      `
    },

    {
      title: "Field-Level Security & Encryption",
      summary: "Hide or encrypt sensitive columns even on records the user can otherwise read.",
      body: () => `
        ${PD.section("Field-Level Security (FLS)", `
          <p>FLS controls Read/Edit on individual fields. Set per profile or permission set.
          When a field is hidden, it's invisible in:</p>
          ${PD.ul([
            "Record detail / edit pages",
            "Related list columns",
            "List views and reports",
            "API responses (REST/SOAP/Apex SOQL when using <code>WITH SECURITY_ENFORCED</code>)"
          ])}
        `)}

        ${PD.section("Enforcing FLS in Apex", `
          ${PD.code(
`// Modern: Schema.security
List<Account> accounts = [
    SELECT Id, Name, Annual_Revenue__c FROM Account
    WITH SECURITY_ENFORCED
];

// Or using the User Mode default in newer API versions:
List<Account> accs = [SELECT Id FROM Account] with USER_MODE;

// Or check explicitly via DescribeFieldResult
if (Schema.sObjectType.Account.fields.Annual_Revenue__c.isAccessible()) {
    // safe to read
}`, { lang: "apex" })}
          ${PD.callout("warn", "Apex defaults to system mode",
            `In <em>without sharing</em> and pre-User-Mode contexts, Apex bypasses FLS by default.
             Always enforce FLS for user-facing classes.`)}
        `, "orange")}

        ${PD.section("Shield Platform Encryption (overview)", `
          <p>Shield encrypts data <em>at rest</em> using tenant-secret keys. It's a paid add-on
          and is mostly outside PD1 scope, but understand:</p>
          ${PD.ul([
            "Classic Encryption: encrypted custom text fields, masked in UI.",
            "Shield Platform Encryption: encrypts standard fields, files, search indexes.",
            "Encrypted fields can break formulas, validation rules, and SOQL filtering."
          ])}
        `)}
      `
    }
  ]
};
