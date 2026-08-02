"use strict";

// =========================================
// Canonical Incident Fields
// =========================================

export const INCIDENT_FIELDS = [
  "number",
  "caller",
  "company",
  "location",
  "department",
  "country",
  "timeZone",

  "opened",
  "openedBy",

  "assignmentGroup",
  "assignedTo",

  "state",
  "substate",

  "priority",
  "impact",
  "urgency",

  "configurationItem",
  "businessService",

  "category",
  "subcategory",

  "shortDescription",
  "description",

  "workNotes",
  "additionalComments",

  "closeCode",
  "closeNotes"
];

// =========================================
// ServiceNow Label Aliases
// =========================================

export const FIELD_ALIASES = {
  number: [
    "Number",
    "Incident Number"
  ],

  caller: [
    "Caller",
    "Caller ID",
    "Requested For"
  ],

  company: [
    "Company"
  ],

  location: [
    "Location"
  ],

  department: [
    "Department"
  ],

  country: [
    "Country"
  ],

  timeZone: [
    "Time Zone",
    "Timezone"
  ],

  opened: [
    "Opened",
    "Opened At"
  ],

  openedBy: [
    "Opened By"
  ],

  assignmentGroup: [
    "Assignment Group"
  ],

  assignedTo: [
    "Assigned To"
  ],

  state: [
    "State"
  ],

  substate: [
    "Substate"
  ],

  priority: [
    "Priority"
  ],

  impact: [
    "Impact"
  ],

  urgency: [
    "Urgency"
  ],

  configurationItem: [
    "Configuration Item",
    "CI",
    "ConfigurationItem"
  ],

  businessService: [
    "Business Service",
    "Service",
    "BusinessService"
  ],

  category: [
    "Category"
  ],

  subcategory: [
    "Subcategory"
  ],

  shortDescription: [
    "Short Description"
  ],

  description: [
    "Description"
  ],

  workNotes: [
    "Work Notes"
  ],

  additionalComments: [
    "Additional Comments",
    "Customer Comments",
    "Comments"
  ],

  closeCode: [
    "Close Code"
  ],

  closeNotes: [
    "Close Notes"
  ]
};