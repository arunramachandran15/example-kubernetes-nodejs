/**
 * Chapter 9 — UI Development (Visualforce, Aura, LWC)
 */
window.PD_CH09 = {
  id: "ch09",
  num: 9,
  title: "UI Development (VF, Aura, LWC)",
  summary: "Visualforce for legacy, Aura for transition, Lightning Web Components for the future. Plus how each integrates with Apex.",
  color: "#6f42c1",
  tag: "PD1",
  pages: [
    {
      title: "Visualforce — the legacy framework",
      summary: "Server-side MVC pages with a tag library. You'll still see them in older orgs.",
      body: () => `
        ${PD.section("When to still use VF", `
          ${PD.ul([
            "PDF rendering (<code>renderAs='pdf'</code>) — LWC can't yet.",
            "Email templates with rich logic.",
            "Embedded into legacy Salesforce Classic or older Lightning pages."
          ])}
        `)}

        ${PD.section("Standard Controller", `
          ${PD.code(
`<apex:page standardController="Account">
    <apex:pageBlock title="Account Detail">
        <apex:pageBlockSection>
            <apex:outputField value="{!Account.Name}" />
            <apex:outputField value="{!Account.Industry}" />
        </apex:pageBlockSection>

        <apex:relatedList list="Contacts" />
    </apex:pageBlock>
</apex:page>`, { lang: "html", file: "AccountDetail.page" })}
        `)}

        ${PD.section("Custom controller + extension", `
          ${PD.code(
`public with sharing class AccountQuickEdit {
    public Account record { get; set; }

    public AccountQuickEdit(ApexPages.StandardController std) {
        this.record = (Account) std.getRecord();
    }

    public PageReference saveAndStay() {
        update record;
        return null;
    }
}`, { lang: "apex", file: "AccountQuickEdit.cls" })}
          ${PD.code(
`<apex:page standardController="Account" extensions="AccountQuickEdit">
    <apex:form>
        <apex:inputField value="{!record.Name}" />
        <apex:commandButton action="{!saveAndStay}" value="Save" />
    </apex:form>
</apex:page>`, { lang: "html", file: "AccountQuickEdit.page" })}
        `, "purple")}

        ${PD.callout("warn", "Visualforce in Lightning",
          "VF pages render inside an <code>iframe</code> in Lightning Experience. JavaScript scope is sandboxed — you can't use <code>sforce</code> APIs that work in Classic.")}
      `
    },

    {
      title: "Aura Components — the bridge",
      summary: "Salesforce's first SPA framework on the platform. Mostly being replaced by LWC, but still present.",
      body: () => `
        ${PD.section("File bundle", `
          <p>An Aura component lives in a folder bundle:</p>
          ${PD.code(
`MyComp/
├── MyComp.cmp        // Markup
├── MyCompController.js  // client-side actions
├── MyCompHelper.js      // shared logic
├── MyComp.css           // styling
├── MyCompRenderer.js    // (rare) custom rendering
└── MyComp.design        // App Builder configuration`, { lang: "javascript" })}
        `)}

        ${PD.section("A simple Aura component", `
          ${PD.code(
`<aura:component implements="force:appHostable" controller="AccountService">
    <aura:attribute name="accounts" type="Account[]" />
    <aura:handler name="init" value="{!this}" action="{!c.doInit}" />

    <ul>
        <aura:iteration items="{!v.accounts}" var="a">
            <li>{!a.Name}</li>
        </aura:iteration>
    </ul>
</aura:component>`, { lang: "html", file: "AccountList.cmp" })}
          ${PD.code(
`({
    doInit: function (cmp) {
        var action = cmp.get('c.listAccounts');
        action.setCallback(this, function (resp) {
            if (resp.getState() === 'SUCCESS') {
                cmp.set('v.accounts', resp.getReturnValue());
            }
        });
        $A.enqueueAction(action);
    }
})`, { lang: "javascript", file: "AccountListController.js" })}
        `)}

        ${PD.section("Events — application & component", `
          ${PD.ul([
            "<strong>Component events</strong> bubble up through the component tree.",
            "<strong>Application events</strong> broadcast to any subscriber globally.",
            "Both follow a fire-and-handle pattern with <code>aura:event</code>."
          ])}
          ${PD.callout("tip", "LWC alternative",
            "In LWC, component events are <code>CustomEvent</code> + <code>@api</code>; cross-DOM messaging uses Lightning Message Service.")}
        `, "orange")}
      `
    },

    {
      title: "Lightning Web Components — the modern way",
      summary: "Web standards (Custom Elements, Shadow DOM, ES Modules) with Salesforce-specific decorators.",
      body: () => `
        ${PD.section("Why LWC", `
          ${PD.ul([
            "Native browser tech — faster, smaller, more standard.",
            "Reactive properties via <code>@track</code> (autotracked in modern API).",
            "<code>@api</code> for public properties; <code>@wire</code> for declarative data binding.",
            "Fully testable with Jest."
          ])}
        `)}

        ${PD.section("Bundle anatomy", `
          ${PD.code(
`accountCard/
├── accountCard.html       // Template
├── accountCard.js         // Component class
├── accountCard.css        // Scoped styles (Shadow DOM)
├── accountCard.js-meta.xml // Metadata (where it's exposed)
└── __tests__/             // Jest tests`, { lang: "javascript" })}
        `)}

        ${PD.section("Component example", `
          ${PD.code(
`<template>
    <lightning-card title={account.data.Name} icon-name="standard:account">
        <div class="slds-p-horizontal_medium">
            <p>Industry: {account.data.Industry}</p>
            <p>Revenue: <lightning-formatted-number value={account.data.AnnualRevenue}
                                                   format-style="currency"></lightning-formatted-number></p>
            <lightning-button label="Refresh" onclick={handleRefresh}></lightning-button>
        </div>
    </lightning-card>
</template>`, { lang: "html", file: "accountCard.html" })}
          ${PD.code(
`import { LightningElement, api, wire } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import getAccount from '@salesforce/apex/AccountService.getAccount';

export default class AccountCard extends LightningElement {
    @api recordId;
    @wire(getAccount, { accountId: '$recordId' }) account;

    handleRefresh() {
        refreshApex(this.account);
    }
}`, { lang: "javascript", file: "accountCard.js" })}
          ${PD.code(
`<?xml version="1.0" encoding="UTF-8"?>
<LightningComponentBundle xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>60.0</apiVersion>
    <isExposed>true</isExposed>
    <targets>
        <target>lightning__RecordPage</target>
    </targets>
</LightningComponentBundle>`, { lang: "xml", file: "accountCard.js-meta.xml" })}
        `, "green")}

        ${PD.section("Apex integration patterns", `
          ${PD.table(
            ["Pattern", "Decorator", "When"],
            [
              ["@wire (cacheable)", "<code>@wire(getAccount, { id: '$id' })</code>", "Read-only data, automatic refresh"],
              ["Imperative", "<code>getAccount({ id })</code> as Promise", "Mutations, fine-grained control"],
              ["Apex with cacheable=false", "Required for any DML", "Save / Delete / Custom logic"]
            ]
          )}
        `)}

        ${PD.section("Click-flow: Deploy your first LWC", `
          ${PD.clickFlow([
            { label: "VS Code + SFDX CLI installed", detail: "Salesforce Extension Pack." },
            { label: "Authorize a dev org", detail: "<code>sf org login web</code>" },
            { label: "<code>sf lightning generate component</code>", detail: "Creates the bundle." },
            { label: "Edit .html, .js, .css", detail: "Save = dev server picks up changes." },
            { label: "<code>sf project deploy start</code>", detail: "Pushes the bundle to org." },
            { label: "Add to a Lightning record page", detail: "Lightning App Builder ▸ drag onto layout." }
          ])}
        `)}
      `
    },

    {
      title: "Component Communication",
      summary: "Parent → child via @api, child → parent via events, sibling/global via Lightning Message Service.",
      body: () => `
        ${PD.section("Parent → child (props)", `
          ${PD.code(
`// Parent template
<c-tier-badge tier="Gold"></c-tier-badge>`, { lang: "html" })}
          ${PD.code(
`// Child
import { LightningElement, api } from 'lwc';
export default class TierBadge extends LightningElement {
    @api tier;
}`, { lang: "javascript" })}
        `)}

        ${PD.section("Child → parent (CustomEvent)", `
          ${PD.code(
`// Child fires
this.dispatchEvent(new CustomEvent('select', {
    detail: { id: this.recordId },
    bubbles: false      // shadow boundary stops it by default
}));`, { lang: "javascript" })}
          ${PD.code(
`<!-- Parent listens -->
<c-account-row onselect={handleSelect}></c-account-row>`, { lang: "html" })}
          ${PD.code(
`handleSelect(e) { console.log(e.detail.id); }`, { lang: "javascript" })}
        `, "purple")}

        ${PD.section("Cross-DOM (Lightning Message Service)", `
          ${PD.code(
`// Define a message channel: SelectedRecord__c.messageChannel-meta.xml
import { publish, subscribe, MessageContext } from 'lightning/messageService';
import SELECTED from '@salesforce/messageChannel/SelectedRecord__c';

export default class Publisher extends LightningElement {
    @wire(MessageContext) ctx;
    handleClick() { publish(this.ctx, SELECTED, { id: '003xxx' }); }
}

export default class Subscriber extends LightningElement {
    @wire(MessageContext) ctx;
    connectedCallback() {
        subscribe(this.ctx, SELECTED, msg => console.log(msg.id));
    }
}`, { lang: "javascript" })}
          ${PD.callout("tip", "Use LMS sparingly",
            "Prefer typed parent/child events for tight coupling. LMS is for genuinely decoupled UI islands across the page (Aura + LWC + VF coexisting).")}
        `, "green")}

        ${PD.section("Communication map", `
          ${PD.flowDiagram(
            [
              { id: "p", label: "Parent LWC", x: 200, y: 80, w: 160 },
              { id: "c1", label: "Child LWC", x: 80, y: 220, w: 140 },
              { id: "c2", label: "Sibling LWC", x: 320, y: 220, w: 160 },
              { id: "lms", label: "Lightning Message Service", x: 540, y: 80, w: 220 },
              { id: "vf", label: "Visualforce Island", x: 540, y: 220, w: 220 }
            ],
            [
              { from: "p", to: "c1", label: "@api" },
              { from: "c1", to: "p", label: "CustomEvent" },
              { from: "p", to: "c2", label: "@api" },
              { from: "c1", to: "lms", label: "publish" },
              { from: "lms", to: "c2", label: "subscribe" },
              { from: "lms", to: "vf", label: "subscribe" }
            ],
            { width: 800, height: 320 }
          )}
        `)}
      `
    }
  ]
};
