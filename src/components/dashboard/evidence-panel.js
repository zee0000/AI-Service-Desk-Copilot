export function renderEvidencePanel(model) {

    return `

<div class="evidencePanel">

    <h2>Evidence Sources</h2>

    <label><input type="checkbox" checked> Ticket Fields (${model.fields.length})</label>

    <label><input type="checkbox" checked> Timeline (${model.timeline.length})</label>

    <label><input type="checkbox" checked> Work Notes (${model.workNotes.length})</label>

    <label><input type="checkbox" checked> Emails (${model.emails.length})</label>

    <label><input type="checkbox" checked> Attachments (${model.attachments.length})</label>

    <label><input type="checkbox" checked> Related Lists (${model.relatedLists.length})</label>

</div>

`;

}