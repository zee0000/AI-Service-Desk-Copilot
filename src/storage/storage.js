// =========================================
// STORAGE HELPER
// =========================================

const DEFAULT_FIELDS = [
    "Number",
    "Short Description",
    "Priority",
    "State",
    "Assignment Group",
    "Assigned To",
    "Caller",
    "Category",
    "Subcategory",
    "Configuration Item",
    "Business Service",
    "Impact",
    "Urgency"
];

async function loadSelectedFields() {

    return new Promise((resolve) => {

        chrome.storage.local.get(
            ["selectedFields"],
            (result) => {

                if (
                    !result.selectedFields ||
                    result.selectedFields.length === 0
                ) {

                    resolve(DEFAULT_FIELDS);
                    return;

                }

                resolve(result.selectedFields);

            }
        );

    });

}

async function saveSelectedFields(fields) {

    return new Promise((resolve) => {

        chrome.storage.local.set(
            {
                selectedFields: fields
            },
            () => {

                resolve(true);

            }
        );

    });

}