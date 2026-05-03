/**
 * Chapter 2 — Data Modeling & Relationships
 */
window.PD_CH02 = {
  id: "ch02",
  num: 2,
  title: "Data Modeling & Relationships",
  summary: "Standard vs custom objects, every field type, the four kinds of relationships, and how to design a real-world schema.",
  color: "#6f42c1",
  tag: "PD1",
  pages: [
    {
      title: "Standard & Custom Objects",
      summary: "What objects look like under the hood, and the difference between what Salesforce ships with versus what you build.",
      body: () => `
        ${PD.section("Objects = tables", `
          <p>An object in Salesforce is conceptually a database table. Each <em>field</em> is a
          column, each <em>record</em> is a row. The platform automatically gives every object
          a primary key (<code class="inline-code">Id</code>), audit fields
          (<code class="inline-code">CreatedById</code>, <code class="inline-code">LastModifiedDate</code>),
          and security columns.</p>
          ${PD.concepts([
            { title: "Standard objects", desc: "Account, Contact, Opportunity, Lead, Case, User, Task — bundled by Salesforce." },
            { title: "Custom objects", desc: "You define them. API name ends with __c (double underscore + c)." },
            { title: "External objects", desc: "Live in another system, accessed via Salesforce Connect; API name ends __x." },
            { title: "Big Objects", desc: "For 1B+ row archival data. Limited query patterns." }
          ])}
        `)}

        ${PD.callout("usecase", "Use case — Pet Adoption Tracker",
          `<p>You're modeling a pet-adoption nonprofit. <strong>Account</strong> stores the shelter,
           <strong>Contact</strong> stores adopters, and you create custom objects
           <strong>Pet__c</strong> and <strong>Adoption__c</strong>. Pet has a lookup to the
           shelter (Account), and Adoption is a junction between Contact and Pet.</p>`)}

        ${PD.section("Click-flow: Create a custom object", `
          ${PD.clickFlow([
            { label: "Setup ▸ Object Manager", detail: "Click 'Create' ▸ Custom Object." },
            { label: "Label & Plural Label", detail: "e.g. Pet / Pets." },
            { label: "Object Name", detail: "Auto-derived API name → Pet__c." },
            { label: "Record Name field", detail: "Pet Name (Text) or Auto Number." },
            { label: "Optional features", detail: "Reports, Activities, Field History." },
            { label: "Save & build the page layout", detail: "Choose deployment status." }
          ])}
        `)}

        ${PD.section("Anatomy of a custom object", `
          ${PD.code(
`// Naming conventions
Pet__c                  // Custom object API name
Pet__c.Name             // Standard Name field
Pet__c.Adoption_Date__c // Custom field on a custom object
Adoption__c.Pet__c      // Lookup field — references Pet__c
Pet__c.OwnerId          // Standard field — every object has owner

// Standard audit fields you get for free
Id, OwnerId, CreatedById, CreatedDate,
LastModifiedById, LastModifiedDate, SystemModstamp`, { lang: "apex" })}
          ${PD.callout("tip", "API name vs Label",
            `The <strong>label</strong> is what users see. The <strong>API name</strong> is what
             your code references. Renaming a label does NOT change the API name.`)}
        `, "green")}

        ${PD.section("Record types — variants of a single object", `
          <p>A <em>Record Type</em> lets one object behave differently for different business
          processes — different picklist values, different page layouts, different page assignments.
          Example: a single <strong>Case</strong> object with record types <em>Hardware</em>,
          <em>Software</em>, and <em>Billing</em>.</p>
          ${PD.callout("warn", "Don't overuse record types",
            "If two record types share 90% of the same picklist values, you probably want one record type with branching automation instead.")}
        `, "orange")}
      `
    },

    {
      title: "Field Types Cheat Sheet",
      summary: "Every primitive field type, when to use each, and the gotchas.",
      body: () => `
        ${PD.section("Primitive field types", `
          ${PD.table(
            ["Type", "Stores", "Notes"],
            [
              ["Text", "≤ 255 chars", "Indexable, sortable, used in keys"],
              ["Text Area (Long)", "≤ 131,072 chars", "Not searchable in some places"],
              ["Text Area (Rich)", "HTML markup", "Limited formatting"],
              ["Number", "Up to 18 digits incl. decimals", "Math, no currency formatting"],
              ["Currency", "Numeric + currency code", "Org-level multi-currency support"],
              ["Percent", "Numeric, displayed with %", "Stored as the entered number (50 = 50%)"],
              ["Date / DateTime", "ISO 8601 date / dateTime", "Time zone aware on DateTime"],
              ["Checkbox", "true / false", "API: Boolean"],
              ["Picklist", "Single value from a list", "Restricted vs unrestricted"],
              ["Multi-Select Picklist", "Multiple values, semicolon-separated", "Avoid for filtering — slow"],
              ["Email / Phone / URL", "Validated text", "Click-to-call on Phone"],
              ["Geolocation", "Latitude + Longitude", "Used with DISTANCE() in SOQL"],
              ["Auto Number", "Read-only, auto-incrementing", "Often used as Record Name"],
              ["Formula", "Calculated, read-only", "Up to ~3,900 characters; chains across relationships"],
              ["Roll-Up Summary", "COUNT/SUM/MIN/MAX of children", "<strong>Master-Detail only</strong>"],
              ["Lookup / Master-Detail / External Lookup", "Foreign key to another object", "See next page"]
            ]
          )}
        `)}

        ${PD.section("Formulas — calculated columns", `
          ${PD.code(
`// Display "VIP" on Accounts with >$1M ARR
IF(Annual_Revenue__c > 1000000, "VIP", "Standard")

// Concatenate a full address
Street__c & ", " & City__c & ", " & State__c & " " & Zip__c

// Cross-object formula via parent relationship
Account.Industry_Tier__c

// Image inline in a record
IMAGE("/img/samples/star.gif", "Top rated")`, { lang: "apex", file: "Formula examples" })}
          ${PD.callout("warn", "Cross-object limit",
            `Formulas can span up to 10 unique relationships and 4,000 compiled characters. If you
             hit it, push the calculation into Apex or a Flow.`)}
        `, "purple")}

        ${PD.section("Roll-Up Summary deep-dive", `
          <p>A Roll-Up Summary on the parent of a Master-Detail relationship aggregates child
          records: <code class="inline-code">SUM(Opportunity_Line_Items.UnitPrice)</code>.</p>
          ${PD.callout("tip", "Roll-Up alternative for Lookups",
            `Lookups don't support roll-ups directly. Use a <strong>Flow</strong>, the
             <em>Declarative Lookup Rollup Summaries</em> AppExchange package, or a custom
             Apex trigger.`)}
        `)}

        ${PD.section("Click-flow: Add a Currency field", `
          ${PD.clickFlow([
            { label: "Object Manager ▸ Account", detail: "Open the object you want to extend." },
            { label: "Fields & Relationships ▸ New", detail: "Launches the field wizard." },
            { label: "Type: Currency", detail: "Pick the type before choosing length/decimal." },
            { label: "Length 16, Decimals 2", detail: "16 digits before the decimal, 2 after." },
            { label: "Field-level security", detail: "Choose which profiles can read/edit." },
            { label: "Add to page layouts", detail: "Pick layouts to drop the field on." }
          ])}
        `)}
      `
    },

    {
      title: "Relationships — Lookup, Master-Detail, Junction",
      summary: "The four relationship types, their behavior, and the canonical many-to-many junction pattern.",
      body: () => `
        ${PD.section("The four relationship types", `
          ${PD.table(
            ["Type", "Cardinality", "Cascade behavior", "Use when"],
            [
              ["<strong>Lookup</strong>", "0..1 to many", "Parent delete: child link cleared (or restricted)", "Loose association, child can exist alone"],
              ["<strong>Master-Detail</strong>", "1 to many (required)", "Cascade delete; child inherits sharing & owner", "Child cannot exist without parent (Order Items → Order)"],
              ["<strong>Many-to-Many (Junction)</strong>", "M:N", "Two Master-Details on a junction object", "Pets ↔ Adopters, Students ↔ Courses"],
              ["<strong>Hierarchical (User)</strong>", "Self-lookup on User only", "n/a", "Manager → direct report chain"],
              ["<strong>External Lookup</strong>", "to External Object", "Indirect via remote system", "Salesforce Connect"]
            ]
          )}
        `)}

        ${PD.section("Master-Detail vs Lookup — at a glance", `
          ${PD.split(
            `<h3>Master-Detail</h3>${PD.ul([
              "Required — child <strong>must</strong> have a parent.",
              "Cascade delete — delete parent ⇒ delete children.",
              "Roll-up summary fields available on parent.",
              "Child inherits parent's <strong>OWD sharing</strong>; no separate owner.",
              "Up to 2 master-detail relationships per object.",
              "Can be <em>converted to Lookup</em> only if no rollups."
            ])}`,
            `<h3>Lookup</h3>${PD.ul([
              "Optional by default; can be marked required.",
              "Parent delete behavior: <em>Don't allow</em>, <em>Clear</em>, or <em>Cascade</em>.",
              "No roll-up summary support natively.",
              "Child has its own owner & sharing.",
              "Up to 40 lookups per object (limit).",
              "Converted to Master-Detail only if every record has a non-null parent."
            ])}`
          )}
        `)}

        ${PD.section("Many-to-many junction object", `
          <p>To model M:N, create a <strong>junction object</strong> with two
          Master-Detail relationships — one to each side.</p>
          ${PD.flowDiagram(
            [
              { id: "stu", label: "Student__c", x: 120, y: 130, kind: "start" },
              { id: "junc", label: "Enrollment__c", x: 380, y: 130, w: 160 },
              { id: "crs", label: "Course__c", x: 640, y: 130, kind: "end" }
            ],
            [
              { from: "stu", to: "junc", label: "Master 1" },
              { from: "crs", to: "junc", label: "Master 2" }
            ],
            { width: 740, height: 240 }
          )}
          ${PD.callout("exam", "Exam tip",
            "The <strong>first</strong> Master-Detail you add to the junction is the <em>primary</em>; deleting that parent cascades. Switch primary by reordering relationships before either master has data.")}
        `, "purple")}

        ${PD.section("Relationship in code (SOQL)", `
          ${PD.code(
`// Child → Parent (lookup field name + dot)
SELECT Id, Name, Account.Industry FROM Contact

// Parent → Children (relationship name in subquery, plural)
SELECT Id, Name,
       (SELECT Id, Subject FROM Cases)
FROM Account

// Custom relationship name uses __r (relationship suffix)
SELECT Id, Name, Pet__r.Breed__c FROM Adoption__c`, { lang: "soql" })}
          ${PD.callout("tip", "__c vs __r",
            "<code>__c</code> is the field's API name. <code>__r</code> is the <strong>relationship name</strong> used to traverse the parent in SOQL or formulas.")}
        `)}

        ${PD.quiz(
          "You need to compute the total Amount of all child Opportunities on a parent custom object. Which approach is supported declaratively without code?",
          [
            "Lookup with a roll-up summary",
            "Master-Detail with a roll-up summary",
            "Cross-object formula with SUM()",
            "External lookup"
          ],
          1,
          "Roll-up summary fields require a <strong>Master-Detail</strong> relationship. Lookups need code or a managed package to roll up."
        )}
      `
    },

    {
      title: "Schema Design Walk-Through",
      summary: "Designing the schema for a real adoption tracker — from whiteboard to Schema Builder.",
      body: () => `
        ${PD.section("The requirements", `
          <p>You're modeling for <em>Happy Tails Adoption Center</em>:</p>
          ${PD.ul([
            "Multiple <strong>Shelters</strong> (use Account)",
            "Each shelter has many <strong>Pets</strong>",
            "<strong>People</strong> (Contacts) can apply to adopt",
            "An <strong>Adoption</strong> records who adopted which pet & when",
            "Each adoption needs an <strong>approval</strong> step",
            "Donations roll up to the shelter total"
          ])}
        `)}

        ${PD.section("Schema diagram", `
          ${PD.flowDiagram(
            [
              { id: "acc", label: "Account (Shelter)", x: 120, y: 80, w: 170 },
              { id: "pet", label: "Pet__c", x: 380, y: 80 },
              { id: "con", label: "Contact (Person)", x: 120, y: 220, w: 170 },
              { id: "ado", label: "Adoption__c", x: 380, y: 220 },
              { id: "don", label: "Donation__c", x: 640, y: 80 }
            ],
            [
              { from: "acc", to: "pet", label: "M-D" },
              { from: "pet", to: "ado", label: "M-D" },
              { from: "con", to: "ado", label: "M-D" },
              { from: "acc", to: "don", label: "M-D rollup" }
            ],
            { width: 800, height: 320 }
          )}
        `)}

        ${PD.section("Field-level decisions", `
          ${PD.table(
            ["Field", "Type", "Why"],
            [
              ["Pet__c.Species__c", "Picklist", "Restricted set; reportable"],
              ["Pet__c.Date_Of_Birth__c", "Date", "Used to compute Age via formula"],
              ["Pet__c.Age__c", "Formula(Number)", "<code>FLOOR((TODAY() - Date_Of_Birth__c)/365)</code>"],
              ["Pet__c.Adopted__c", "Checkbox", "Quick filter & roll-up COUNT(Adopted Pets)"],
              ["Adoption__c.Status__c", "Picklist", "Pending / Approved / Rejected"],
              ["Adoption__c.Approved_Date__c", "DateTime", "Set by approval process"],
              ["Donation__c.Amount__c", "Currency", "SUM rolls up to Account"]
            ]
          )}
        `)}

        ${PD.section("Click-flow: Schema Builder", `
          ${PD.clickFlow([
            { label: "Setup ▸ Schema Builder", detail: "Visualize the model graphically." },
            { label: "Drag Pet__c from sidebar", detail: "Place it on canvas." },
            { label: "Click Elements ▸ Master-Detail", detail: "Drop it on the relationship line." },
            { label: "Drag from Pet__c to Account", detail: "Auto-creates the field." },
            { label: "Save layout", detail: "Schema Builder persists schema, not just visualization." }
          ])}
        `)}

        ${PD.callout("tip", "Design tip",
          `Always start with relationships, not fields. The relationship choice (Lookup vs M-D)
           constrains roll-ups, ownership, and sharing — all of which are hard to change later.`)}

        ${PD.callout("exam", "Exam tip",
          "If a question says 'we need to roll up the count' or 'when parent is deleted children should also delete', the answer is <strong>Master-Detail</strong>.")}
      `
    }
  ]
};
