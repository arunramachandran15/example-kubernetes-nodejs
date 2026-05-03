/**
 * Chapter 5 — User Interface Customization
 */
window.PD_CH05 = {
  id: "ch05",
  num: 5,
  title: "User Interface Customization",
  summary: "Apps, tabs, page layouts, Lightning record pages, dynamic forms, and the App Builder click flow.",
  color: "#ff9a3c",
  tag: "PD1",
  pages: [
    {
      title: "Apps, Tabs & Navigation",
      summary: "How users land in the right experience and navigate between objects.",
      body: () => `
        ${PD.section("Lightning Apps", `
          <p>An <strong>App</strong> is a navigation bar of tabs plus a utility bar. Switch apps
          via the App Launcher (9-dot grid icon).</p>
          ${PD.concepts([
            { title: "Standard apps", desc: "Sales, Service, Marketing — pre-built." },
            { title: "Custom apps", desc: "Setup ▸ App Manager ▸ New Lightning App." },
            { title: "Console apps", desc: "Multi-tab workspace, primary/sub-tabs, agent productivity." }
          ])}
        `)}

        ${PD.section("Tab types", `
          ${PD.table(
            ["Tab type", "Source"],
            [
              ["Standard object tab", "Auto from each standard object"],
              ["Custom object tab", "Setup ▸ Tabs ▸ Custom Object Tab"],
              ["Visualforce tab", "Hosts a VF page"],
              ["Lightning Component tab", "Hosts an Aura/LWC component"],
              ["Web tab", "Embeds external URL"]
            ]
          )}
          ${PD.callout("tip", "Tab visibility",
            "Tabs are visible only if profile/permission set grants <strong>Tab Settings = Default On</strong> AND the user has Read on the underlying object.")}
        `)}

        ${PD.section("Click-flow: Build a Lightning App", `
          ${PD.clickFlow([
            { label: "Setup ▸ App Manager ▸ New Lightning App", detail: "" },
            { label: "App details + branding", detail: "Logo, primary color." },
            { label: "Choose nav style", detail: "Standard or Console." },
            { label: "Add utility items", detail: "History, Notes, Open CTI Softphone." },
            { label: "Select navigation tabs", detail: "Drag from available to selected." },
            { label: "Assign to user profiles", detail: "Determines who sees the app." },
            { label: "Save & open the App Launcher", detail: "Verify the new app appears." }
          ])}
        `)}
      `
    },

    {
      title: "Page Layouts & Compact Layouts",
      summary: "The classic record page layout, compact layout for highlights, and search layouts.",
      body: () => `
        ${PD.section("Page Layouts", `
          <p>A page layout determines the <em>fields, related lists, buttons, and sections</em>
          shown on a record's detail/edit form. Multiple layouts can exist per object and are
          assigned per <strong>profile + record type</strong>.</p>
        `)}

        ${PD.section("Click-flow: Edit a page layout", `
          ${PD.clickFlow([
            { label: "Object Manager ▸ Page Layouts", detail: "" },
            { label: "Open the layout editor", detail: "Drag-and-drop palette at the top." },
            { label: "Drag fields into sections", detail: "Mark required or read-only via wrench." },
            { label: "Configure related lists", detail: "Pick columns and sort order." },
            { label: "Mobile & Lightning Actions", detail: "Quick actions for highlights panel." },
            { label: "Page Layout Assignment", detail: "Map profiles + record types to layouts." }
          ])}
        `)}

        ${PD.section("Compact Layout", `
          <p>Drives the <strong>highlights panel</strong> (top of every Lightning record) and
          mobile card view. Up to 10 fields. Choose what users always need to see at-a-glance.</p>
        `)}

        ${PD.section("Search Layout", `
          <p>Controls columns shown in list views and lookup search dialogs.</p>
          ${PD.callout("tip", "Don't confuse them",
            "Page Layout = full record form. Compact = highlights. Search Layout = lookup / list view columns. All three exist independently.")}
        `)}
      `
    },

    {
      title: "Lightning App Builder & Record Pages",
      summary: "Component-based assembly of record, app, and home pages — replacing the old detail page for many use cases.",
      body: () => `
        ${PD.section("Three page types", `
          ${PD.concepts([
            { title: "App Page", desc: "Standalone landing inside an app — dashboards, tools." },
            { title: "Home Page", desc: "What users see when they click Home." },
            { title: "Record Page", desc: "Detail view per object & record type. Modular components." }
          ])}
        `)}

        ${PD.section("Component palette", `
          ${PD.ul([
            "<strong>Highlights Panel</strong> — uses Compact Layout.",
            "<strong>Tabs</strong> — group sub-content.",
            "<strong>Record Detail / Dynamic Form</strong> — fields straight from page layout.",
            "<strong>Related Lists</strong> — single or related-list quick-links.",
            "<strong>Path</strong> — visual stage progress bar.",
            "<strong>Custom LWCs</strong> — your own components, dropped on the page."
          ])}
        `)}

        ${PD.section("Dynamic Forms — the modern layout", `
          <p>Dynamic Forms break the legacy 'one big page layout' into individual field components
          you can place anywhere. Each field has its own <strong>visibility filter</strong>
          (e.g. only show <code>Discount__c</code> when Status is 'Negotiation').</p>
          ${PD.callout("tip", "Migration",
            "On Object Manager ▸ Lightning Record Pages ▸ click 'Upgrade Now' on the Record Detail component to convert to Dynamic Forms.")}
        `, "purple")}

        ${PD.section("Click-flow: Build a Lightning Record Page", `
          ${PD.clickFlow([
            { label: "Setup ▸ Lightning App Builder ▸ New", detail: "" },
            { label: "Choose Record Page", detail: "Select object." },
            { label: "Pick a starting template", detail: "Header + Two-Column is common." },
            { label: "Drag components onto regions", detail: "Highlights, Tabs, custom LWCs." },
            { label: "Set component visibility filters", detail: "Filter by record field, user profile, device." },
            { label: "Save → Activate", detail: "App default / Form Factor / Profile-specific." }
          ])}
        `)}

        ${PD.callout("usecase", "Use case — different layouts per region",
          "Ship one record page where the 'Compliance' tab is visible only to users in EU profile, using the component visibility filter. No page-layout proliferation needed.")}
      `
    },

    {
      title: "Quick Actions & Buttons",
      summary: "Quick actions, custom buttons, list-view buttons, and the new Lightning record page actions.",
      body: () => `
        ${PD.section("Quick action types", `
          ${PD.table(
            ["Type", "Purpose"],
            [
              ["Create a Record", "Pre-populated child record (e.g. New Task on a Contact)"],
              ["Update a Record", "Edit specific fields with a smaller modal"],
              ["Log a Call", "Standard activity quick-create"],
              ["Send Email", "Email composer pre-populated"],
              ["Lightning Component Action", "Launches an LWC/Aura modal"],
              ["Flow Action", "Launches a Screen Flow"]
            ]
          )}
        `)}

        ${PD.section("Custom buttons (legacy)", `
          ${PD.ul([
            "<strong>Detail page button</strong> — appears on record detail.",
            "<strong>List button</strong> — bulk action from a list view (with or without record selection).",
            "<strong>Custom link</strong> — URL hyperlink (often using merge fields).",
            "Behavior: Execute JavaScript (deprecated in Lightning), URL, Visualforce."
          ])}
          ${PD.callout("warn", "JavaScript buttons are dead in Lightning",
            "Migrate <code>execute JavaScript</code> buttons to Quick Actions, LWCs, or Flows.")}
        `, "orange")}

        ${PD.section("Use case — One-click 'Send Welcome Email'", `
          ${PD.ol([
            "Create a Quick Action of type <em>Send Email</em>.",
            "Choose the Welcome email template.",
            "Add the action to the Contact Lightning record page Highlights actions.",
            "Bulk-test it via list view."
          ])}
        `, "green")}
      `
    }
  ]
};
