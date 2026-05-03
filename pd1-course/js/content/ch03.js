/**
 * Chapter 3 — Logic & Process Automation
 */
window.PD_CH03 = {
  id: "ch03",
  num: 3,
  title: "Logic & Process Automation",
  summary: "Validation rules, Flow Builder, approval processes, and the order of execution that ties everything together.",
  color: "#2e844a",
  tag: "PD1",
  pages: [
    {
      title: "Validation Rules",
      summary: "Stop bad data at the source — without a single line of Apex.",
      body: () => `
        ${PD.section("What are validation rules?", `
          <p>A validation rule is a formula that returns <strong>true when the record is invalid</strong>.
          When the formula evaluates to true, the platform throws a user-facing error and the
          save is blocked.</p>
          ${PD.callout("exam", "Counter-intuitive",
            "Most rules elsewhere fire when a condition is <em>true</em>; here, returning true means <strong>fail</strong>. Read it as 'block save if …'.")}
        `)}

        ${PD.section("Use case — Phone required for VIP accounts", `
          ${PD.code(
`AND(
  ISPICKVAL(Industry_Tier__c, "Platinum"),
  ISBLANK(Phone)
)`, { lang: "apex", file: "Account.Phone_required_for_VIP" })}
          <p>Add an <strong>Error Message</strong> like <em>"VIP accounts must have a phone
          number"</em> and choose where it appears (Top of Page or next to the field).</p>
        `, "green")}

        ${PD.section("Click-flow: Create a validation rule", `
          ${PD.clickFlow([
            { label: "Object Manager ▸ Account", detail: "Pick the object to guard." },
            { label: "Validation Rules ▸ New", detail: "Opens the formula editor." },
            { label: "Rule Name + Description", detail: "Name uses underscores; description is critical." },
            { label: "Write the formula", detail: "Returns TRUE when the record is invalid." },
            { label: "Error message + location", detail: "Top of Page or next to a specific field." },
            { label: "Activate", detail: "Inactive rules don't fire. Always test in a sandbox first." }
          ])}
        `)}

        ${PD.section("Common formula functions", `
          ${PD.table(
            ["Function", "Use"],
            [
              ["<code>ISBLANK(field)</code>", "Empty text or null number"],
              ["<code>ISNULL(field)</code>", "Null only (don't use on text)"],
              ["<code>ISPICKVAL(picklist, 'value')</code>", "Picklist comparison"],
              ["<code>ISCHANGED(field)</code>", "Field changed since prior commit (record edits only)"],
              ["<code>PRIORVALUE(field)</code>", "Old value during update"],
              ["<code>$User.ProfileId</code>", "Branch by current user's profile"],
              ["<code>$Profile.Name == 'System Administrator'</code>", "Bypass for admins"]
            ]
          )}
          ${PD.callout("tip", "Bypass tip",
            "Wrap rules in <code class='inline-code'>NOT($Permission.Bypass_Validation__c)</code> using a custom permission to let integration users skip rules.")}
        `)}
      `
    },

    {
      title: "Flow Builder",
      summary: "The modern, declarative replacement for Workflow Rules and Process Builder.",
      body: () => `
        ${PD.section("Flow types", `
          ${PD.concepts([
            { title: "Screen Flow", desc: "Multi-step UI for users — collect input, route, save records.", accent: "#0176d3" },
            { title: "Record-Triggered Flow", desc: "Replaces Workflow + Process Builder. Runs before-save or after-save.", accent: "#6f42c1" },
            { title: "Scheduled Flow", desc: "Runs on a schedule against a batch of records (e.g. nightly cleanup).", accent: "#2e844a" },
            { title: "Auto-Launched Flow", desc: "Invoked from Apex, REST, or another flow. No UI." },
            { title: "Platform Event Flow", desc: "Reacts to platform events (pub/sub)." }
          ])}
        `)}

        ${PD.section("Before-save vs After-save record-triggered flows", `
          ${PD.table(
            ["Aspect", "Before-Save (Fast Field Updates)", "After-Save"],
            [
              ["When", "During the same DML transaction, before commit", "After the record is committed"],
              ["Faster?", "Yes — no extra DML on the same record", "Slower — needs an additional DML"],
              ["Can update the same record?", "Yes, directly", "Only via Update Records element"],
              ["Can create related records?", "No", "Yes"],
              ["Can call sub-flows / Apex?", "Limited", "Full access"]
            ]
          )}
          ${PD.callout("tip", "Choose before-save when you can",
            "If your flow only updates fields on the saving record, before-save is ~10× faster.")}
        `)}

        ${PD.section("Flow visualized", `
          ${PD.flowDiagram(
            [
              { id: "start", label: "Start", x: 100, y: 70, kind: "start" },
              { id: "dec", label: "Industry = Tech?", x: 320, y: 70, kind: "decision", w: 180 },
              { id: "set", label: "Set Tier__c = 'Gold'", x: 580, y: 70, w: 200 },
              { id: "skip", label: "End (no change)", x: 320, y: 220, kind: "end", w: 180 },
              { id: "end", label: "End (saved)", x: 580, y: 220, kind: "end" }
            ],
            [
              { from: "start", to: "dec", animated: true },
              { from: "dec", to: "set", label: "Yes" },
              { from: "dec", to: "skip", label: "No" },
              { from: "set", to: "end" }
            ],
            { width: 760, height: 320 }
          )}
        `)}

        ${PD.section("Click-flow: Build a record-triggered flow", `
          ${PD.clickFlow([
            { label: "Setup ▸ Flows ▸ New Flow", detail: "" },
            { label: "Choose Record-Triggered Flow", detail: "Object: Account; trigger: Created or Updated." },
            { label: "Optimize for: Fast Field Updates", detail: "Before-save mode." },
            { label: "Add a Decision element", detail: "Industry = Technology?" },
            { label: "Add Update Triggering Record", detail: "Set Industry_Tier__c = 'Gold'." },
            { label: "Save & Activate", detail: "Inactive flows do nothing in production." }
          ])}
        `)}

        ${PD.callout("usecase", "Use case — Auto-tag VIPs",
          "Whenever an Account is updated and Annual Revenue passes $1M, automatically tag it as VIP and notify the AE via Chatter post — entirely from Flow Builder.")}
      `
    },

    {
      title: "Approval Processes",
      summary: "Multi-step approval routing, dynamic approver selection, and final approval/rejection automation.",
      body: () => `
        ${PD.section("Anatomy of an approval process", `
          ${PD.flowDiagram(
            [
              { id: "sub", label: "User submits record", x: 110, y: 70, kind: "start", w: 180 },
              { id: "lock", label: "Record locked", x: 360, y: 70, w: 160 },
              { id: "step1", label: "Step 1: Manager", x: 580, y: 70, w: 180 },
              { id: "dec", label: "Approved?", x: 360, y: 220, kind: "decision" },
              { id: "approved", label: "Final Approval Actions", x: 110, y: 360, kind: "end", w: 200 },
              { id: "rejected", label: "Final Rejection Actions", x: 580, y: 360, kind: "end", w: 200 }
            ],
            [
              { from: "sub", to: "lock", animated: true },
              { from: "lock", to: "step1" },
              { from: "step1", to: "dec" },
              { from: "dec", to: "approved", label: "Yes" },
              { from: "dec", to: "rejected", label: "No" }
            ],
            { width: 800, height: 440 }
          )}
        `)}

        ${PD.section("Use case — Discount approval", `
          <p>Sales reps can give up to 20% discount. Anything higher needs:</p>
          ${PD.ol([
            "Direct manager approval",
            "VP of Sales approval if discount > 35%",
            "On approval: set <code>Status__c = 'Approved'</code> and email the customer.",
            "On rejection: set <code>Status__c = 'Rejected'</code>, unlock for re-edit."
          ])}
        `, "green")}

        ${PD.section("Click-flow: Configure", `
          ${PD.clickFlow([
            { label: "Setup ▸ Approval Processes", detail: "Pick the object." },
            { label: "Use Standard or Jump Start Wizard", detail: "Standard wizard for multi-step." },
            { label: "Entry criteria", detail: "Discount__c > 0.20" },
            { label: "Approver: Manager hierarchy or queue", detail: "Look up user manager field." },
            { label: "Add steps with criteria", detail: "Step 2 only if discount > 0.35." },
            { label: "Final approval & rejection actions", detail: "Field updates, emails, tasks." },
            { label: "Activate the process", detail: "" }
          ])}
        `)}

        ${PD.callout("warn", "Records are locked",
          "While in approval, the record is locked: edits are blocked except for designated approvers. Use <code>Approval.unlock()</code> in Apex if you need to programmatically unlock.")}

        ${PD.callout("exam", "Exam tip",
          "If a requirement says <em>'requires multi-step sign-off'</em> or <em>'lock the record while pending'</em>, the answer is an <strong>Approval Process</strong>, not a Flow.")}
      `
    },

    {
      title: "Order of Execution",
      summary: "The single most-tested concept on PD1: what runs when a record is saved.",
      body: () => `
        ${PD.section("The canonical save order", `
          <ol>
            <li>Original record loaded (or new one initialized).</li>
            <li>Field values from the request overwrite old values.</li>
            <li><strong>System validation</strong> — required fields, max length, etc.</li>
            <li><strong>Before-save flows</strong> (record-triggered, fast-field-update).</li>
            <li><strong>Before-triggers</strong> (Apex).</li>
            <li>System validation runs again (after Apex).</li>
            <li>Record saved to DB but not yet committed.</li>
            <li><strong>After-triggers</strong> (Apex).</li>
            <li>Assignment rules.</li>
            <li>Auto-response rules.</li>
            <li><strong>Workflow rules</strong> (legacy) → if any update field, before-trigger + after-trigger fire <em>once more</em> on that workflow update.</li>
            <li>Processes (Process Builder) and <strong>after-save flows</strong>.</li>
            <li>Escalation rules.</li>
            <li>Entitlement rules.</li>
            <li>Roll-up summary on the parent (and grandparent).</li>
            <li>Criteria-based sharing evaluated.</li>
            <li>DML committed.</li>
            <li><strong>Post-commit logic</strong>: emails sent, async Apex (queueable, future) enqueued.</li>
          </ol>
        `, "purple")}

        ${PD.callout("warn", "The infinite-loop trap",
          "If a workflow updates a field and your trigger reacts to that field by updating something else, you can recurse. Use a <strong>static set of processed Ids</strong> in your trigger handler to short-circuit re-entry.")}

        ${PD.section("Visual cheat-sheet", `
          ${PD.flowDiagram(
            [
              { id: "v", label: "System Validation", x: 100, y: 60, w: 180 },
              { id: "bf", label: "Before Flow", x: 320, y: 60, w: 150 },
              { id: "bt", label: "Before Triggers", x: 510, y: 60, w: 160 },
              { id: "save", label: "Save (no commit)", x: 700, y: 60, w: 170 },
              { id: "at", label: "After Triggers", x: 100, y: 200, w: 160 },
              { id: "wf", label: "Workflow Rules", x: 290, y: 200, w: 160 },
              { id: "af", label: "After-Save Flow", x: 480, y: 200, w: 170 },
              { id: "rl", label: "Roll-Up + Sharing", x: 680, y: 200, w: 170 },
              { id: "cm", label: "Commit + Async", x: 400, y: 320, kind: "end", w: 200 }
            ],
            [
              { from: "v", to: "bf", animated: true },
              { from: "bf", to: "bt" },
              { from: "bt", to: "save" },
              { from: "save", to: "at" },
              { from: "at", to: "wf" },
              { from: "wf", to: "af" },
              { from: "af", to: "rl" },
              { from: "rl", to: "cm" }
            ],
            { width: 880, height: 380 }
          )}
        `)}

        ${PD.quiz(
          "When does the post-commit logic (emails, async Apex enqueue) fire?",
          [
            "Before validation rules",
            "Between before- and after-triggers",
            "After the database commit",
            "Inside the workflow phase"
          ],
          2,
          "Sending emails and enqueueing async Apex run <strong>after the database commit</strong>. This is why uncommitted work prevents <code>System.enqueueJob()</code> in some contexts."
        )}
      `
    }
  ]
};
