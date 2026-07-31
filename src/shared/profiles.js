// =========================================
// SERVICENOW RECORD PROFILES
// =========================================

export const RECORD_PROFILES = {

    incident: {

        general: {
            number: "number",
            caller: "caller",
            company: "company",
            location: "location",
            department: "department",
            country: "country",
            timeZone: "timeZone"
        },

        assignment: {
            opened: "opened",
            openedBy: "openedBy",
            assignmentGroup: "assignmentGroup",
            assignedTo: "assignedTo",
            state: "state",
            substate: "substate"
        },

        classification: {
            priority: "priority",
            impact: "impact",
            urgency: "urgency",
            businessService: "businessService",
            configurationItem: "configurationItem",
            category: "category",
            subcategory: "subcategory"
        },

        description: {
            shortDescription: "shortDescription",
            description: "description"
        },

        notes: {
            workNotes: "workNotes",
            additionalComments: "additionalComments"
        },

        closure: {
            closeCode: "closeCode",
            closeNotes: "closeNotes"
        }

    },

    change_request: {

        general: {
            number: "number",
            caller: "requested by",
            company: "",
            location: "",
            department: "",
            country: "",
            timeZone: ""
        },

        assignment: {
            opened: "requested by date",
            openedBy: "openedBy",
            assignmentGroup: "assignmentGroup",
            assignedTo: "assignedTo",
            state: "state",
            substate: ""
        },

        classification: {
            priority: "priority",
            impact: "risk",
            urgency: "",
            businessService: "",
            configurationItem: "configurationItem",
            category: "change type",
            subcategory: ""
        },

        description: {
            shortDescription: "shortDescription",
            description: "description"
        },

        notes: {
            workNotes: "workNotes",
            additionalComments: "additionalComments"
        },

        closure: {
            closeCode: "completion code",
            closeNotes: ""
        }

    }

};