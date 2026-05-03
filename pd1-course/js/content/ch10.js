/**
 * Chapter 10 — Debugging & Deployment
 */
window.PD_CH10 = {
  id: "ch10",
  num: 10,
  title: "Debugging & Deployment",
  summary: "Debug logs, the Developer Console, Change Sets, Salesforce DX, and the sandbox lifecycle.",
  color: "#16325c",
  tag: "PD1",
  pages: [
    {
      title: "Debug Logs & Developer Console",
      summary: "How to capture, filter, and read what your code is actually doing.",
      body: () => `
        ${PD.section("Setting up a debug log", `
          ${PD.clickFlow([
            { label: "Setup ▸ Debug Logs", detail: "Or open the Dev Console." },
            { label: "New Trace Flag", detail: "Pick the user being traced." },
            { label: "Set log levels", detail: "Apex Code = FINEST is most verbose." },
            { label: "Trigger the action", detail: "Login, Apex run, or trigger fire." },
            { label: "Open the new log entry", detail: "Sorted by timestamp, newest first." }
          ])}
          ${PD.callout("warn", "Logs are capped",
            "Each log is capped at 20 MB; older entries truncate. Set log levels carefully — FINEST on every category fills the buffer fast.")}
        `)}

        ${PD.section("System.debug & log levels", `
          ${PD.code(
`System.debug(LoggingLevel.ERROR, 'Bad payload: ' + payload);
System.debug(LoggingLevel.INFO,  'Step 3 reached');
System.debug(account);          // pretty-prints the SObject
System.debug(JSON.serializePretty(account));`, { lang: "apex" })}
        `)}

        ${PD.section("Anonymous Apex (Dev Console ▸ Execute Anonymous)", `
          ${PD.code(
`// One-off scripting in any context
List<Account> stale = [
    SELECT Id FROM Account WHERE LastActivityDate < LAST_N_DAYS:90
];
for (Account a : stale) a.Status__c = 'Stale';
update stale;
System.debug('Updated ' + stale.size() + ' accounts');`, { lang: "apex" })}
          ${PD.callout("tip", "Power tool",
            `Execute Anonymous runs whatever you paste with the current user's permissions. Great for
             one-off data fixes; dangerous in production — always scope your queries.`)}
        `, "purple")}

        ${PD.section("Reading a log — what to look for", `
          ${PD.ul([
            "<code>EXECUTION_STARTED</code> / <code>EXECUTION_FINISHED</code> mark transaction boundaries.",
            "<code>SOQL_EXECUTE_BEGIN</code> shows every query — count them against the 100 limit.",
            "<code>DML_BEGIN</code> shows DML — count against the 150 limit.",
            "<code>LIMIT_USAGE_FOR_NS</code> at the end summarizes governor usage.",
            "<code>USER_DEBUG</code> rows are your <code>System.debug()</code> output."
          ])}
        `)}
      `
    },

    {
      title: "Sandboxes & Environments",
      summary: "Dev, Dev Pro, Partial Copy, Full Copy — what each is for.",
      body: () => `
        ${PD.section("Sandbox types", `
          ${PD.table(
            ["Type", "Storage", "Includes data?", "Refresh interval", "Use"],
            [
              ["<strong>Developer</strong>", "200 MB", "Metadata only", "Daily", "Personal coding"],
              ["<strong>Developer Pro</strong>", "1 GB", "Metadata only", "Daily", "Larger dev datasets"],
              ["<strong>Partial Copy</strong>", "5 GB", "Sample data via template", "5 days", "QA/UAT with realistic subset"],
              ["<strong>Full Copy</strong>", "Production size", "Everything", "29 days", "Performance / load / final UAT"]
            ]
          )}
          ${PD.callout("tip", "Refresh discipline",
            "Refreshing wipes the sandbox. Treat it as ephemeral — never store anything that isn't in source control.")}
        `)}

        ${PD.section("Environment lifecycle", `
          ${PD.flowDiagram(
            [
              { id: "dev", label: "Developer Sandbox", x: 100, y: 80, w: 180 },
              { id: "ci", label: "CI / Build", x: 320, y: 80, w: 140 },
              { id: "qa", label: "Partial Copy (QA)", x: 510, y: 80, w: 180 },
              { id: "uat", label: "Full Copy (UAT)", x: 250, y: 220, w: 180, kind: "decision" },
              { id: "prod", label: "Production", x: 510, y: 220, w: 160, kind: "end" }
            ],
            [
              { from: "dev", to: "ci", animated: true },
              { from: "ci", to: "qa" },
              { from: "qa", to: "uat" },
              { from: "uat", to: "prod" }
            ],
            { width: 760, height: 320 }
          )}
        `)}
      `
    },

    {
      title: "Change Sets vs Salesforce DX",
      summary: "The two main deployment paths, and why DX is the modern default.",
      body: () => `
        ${PD.section("Change Sets — point-and-click deploy", `
          ${PD.ul([
            "Created in source org, uploaded as <strong>Outbound</strong>, received as <strong>Inbound</strong>.",
            "Connection between orgs requires <strong>Deployment Settings ▸ Allow Inbound Changes</strong>.",
            "Add components individually; <strong>View / Add Dependencies</strong> button helps.",
            "Run all local tests on deploy; can't deploy if any fail."
          ])}
          ${PD.callout("warn", "Change-set pain points",
            "No diff, no version control, manual selection of every component. Fine for simple admin work; painful for code-heavy projects.")}
        `, "orange")}

        ${PD.section("Salesforce DX (SFDX / sf CLI)", `
          ${PD.code(
`# Authorize org
sf org login web --alias dev

# Create scratch org (ephemeral, defined by config)
sf org create scratch --definition-file config/project-scratch-def.json --alias scratchA

# Pull metadata to source format
sf project retrieve start --metadata ApexClass:AccountService

# Deploy to a target org
sf project deploy start --target-org dev

# Run tests with coverage
sf apex run test --code-coverage --result-format human

# Open the org in browser
sf org open --target-org dev`, { lang: "javascript", file: "Common SFDX commands" })}
        `, "green")}

        ${PD.section("Source format vs Metadata format", `
          ${PD.table(
            ["Aspect", "Metadata format", "Source format"],
            [
              ["File layout", "Single zip-style dump", "One folder per metadata type / per component"],
              ["Diff-friendly?", "Bad — lots of XML noise", "Yes — one file = one component"],
              ["Used by", "ant-migration-tool, raw Metadata API", "SFDX projects"],
              ["Recommended", "Legacy or specific edge cases", "Default for new projects"]
            ]
          )}
        `)}

        ${PD.section("Click-flow: Deploy via Change Set", `
          ${PD.clickFlow([
            { label: "Source org ▸ Setup ▸ Outbound Change Sets", detail: "" },
            { label: "New ▸ name + description", detail: "" },
            { label: "Add components ▸ View/Add Dependencies", detail: "Catch missing fields/classes." },
            { label: "Upload to target sandbox", detail: "" },
            { label: "Target org ▸ Inbound Change Sets ▸ Deploy", detail: "Choose test level." }
          ])}
        `)}

        ${PD.callout("exam", "Deployment test levels",
          "<code>RunLocalTests</code> (the default & required for prod) runs all tests except those in managed packages. <code>RunSpecifiedTests</code> requires explicit list & ≥75% on changed classes.")}
      `
    },

    {
      title: "Version Control & CI",
      summary: "Git as the source of truth, scratch orgs as ephemeral environments, and pipelines that automate it.",
      body: () => `
        ${PD.section("Project layout", `
          ${PD.code(
`my-sf-project/
├── force-app/
│   └── main/default/
│       ├── classes/
│       │   ├── AccountService.cls
│       │   └── AccountService.cls-meta.xml
│       ├── triggers/
│       ├── lwc/
│       └── objects/
├── config/project-scratch-def.json
├── manifest/package.xml
├── sfdx-project.json
└── .github/workflows/ci.yml`, { lang: "javascript" })}
        `)}

        ${PD.section("CI pipeline outline", `
          ${PD.code(
`name: SF Validate
on: [pull_request]
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci && npx @salesforce/cli --version
      - name: Auth dev hub
        run: sf org login jwt --client-id $CONSUMER_KEY --jwt-key-file server.key --username $HUB_USERNAME --set-default-dev-hub
      - name: Create scratch org
        run: sf org create scratch -f config/project-scratch-def.json -d -a ci -y 1
      - name: Deploy
        run: sf project deploy start -o ci
      - name: Run tests
        run: sf apex run test -c -r human -w 30 -o ci`, { lang: "javascript", file: ".github/workflows/ci.yml" })}
          ${PD.callout("tip", "Source-driven development",
            "Treat your repo as the single source of truth. Sandboxes are disposable runtimes; pull every change back to git.")}
        `, "purple")}

        ${PD.section("Unlocked vs Managed packages", `
          ${PD.table(
            ["Aspect", "Unlocked", "Managed"],
            [
              ["Audience", "Internal teams", "ISVs distributing on AppExchange"],
              ["Source visibility", "Visible to subscribers", "Hidden behind namespace"],
              ["Versioning", "Yes", "Yes — strictly required"],
              ["Use case", "Modular org architecture", "Commercial products"]
            ]
          )}
        `)}
      `
    }
  ]
};
