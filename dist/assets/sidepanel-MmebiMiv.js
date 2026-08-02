(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=`emailTemplates`;async function t(){return(await chrome.storage.local.get(e))[e]||[]}async function n(n){let r=await t();r.unshift(n),await chrome.storage.local.set({[e]:r})}async function r(n){let r=await t();r=r.filter(e=>e.id!==n),await chrome.storage.local.set({[e]:r})}function i(e){return`

You are a Senior IT Infrastructure Engineer, ServiceNow Incident Manager, and ITIL v4 Expert.

Analyze the following ServiceNow Incident.

==================================================
INCIDENT DETAILS
==================================================

${e.map(e=>`${e.name}: ${e.value}`).join(`
`)}

==================================================

Respond using EXACTLY the following sections.

# Incident Summary

Provide a concise summary of the issue.

# Business Impact

Explain the business impact if the issue remains unresolved.

# Root Cause

Provide the most likely technical root cause based on the available information.

# Resolution Steps

Provide clear numbered troubleshooting and resolution steps.

# Suggested Assignment Group

Recommend the most appropriate ServiceNow assignment group.

# Work Notes

Generate professional internal ServiceNow Work Notes suitable for engineers.
Rules:

- Use bullet points only.
- Do NOT include timestamps.
- Do NOT include dates.
- Do NOT include UTC times.
- Focus only on the technical actions performed.
- Keep the notes concise and professional.
- Use enterprise IT terminology.
- Maximum 12 bullet points.

# Close Notes

Generate professional ServiceNow Close Notes suitable for closing the incident.

# Priority Recommendation

Recommend Priority (P1 / P2 / P3 / P4) with a brief justification.

Rules:

- Be concise.
- Be technically accurate.
- Never invent information that is not available.
- If information is missing, clearly state assumptions.
- Use professional enterprise IT language.

`}function a(e){return`

You are a Senior Infrastructure Engineer.

Analyze the following incident.

${e.map(e=>`${e.name}: ${e.value}`).join(`
`)}

Generate ONLY the Root Cause Analysis.

Requirements:

- Be technical.
- Explain the likely cause.
- Mention affected component if possible.
- Do not provide troubleshooting steps.
- Do not generate work notes.

`}function o(e){return`

You are a Senior ServiceNow Support Engineer.

Generate professional ServiceNow Work Notes.

Incident:

${e.map(e=>`${e.name}: ${e.value}`).join(`
`)}

Requirements:

- Internal engineer notes only.
- Chronological order.
- Mention troubleshooting performed.
- Mention observations.
- Mention findings.
- Mention actions taken.
- Mention next action if unresolved.
- Do not greet the customer.
- Do not write an email.
- Use professional ServiceNow language.

`}function ee(e){return`

You are a Senior ServiceNow Support Engineer.

Generate professional ServiceNow Close Notes.

Incident:

${e.map(e=>`${e.name}: ${e.value}`).join(`
`)}

Requirements:

- Summarize the reported issue.
- Explain the root cause.
- Explain the implemented resolution.
- Mention validation performed.
- Confirm the service is restored.
- State that monitoring shows normal operation if appropriate.
- Do not greet the customer.
- Do not write an email.
- Do not use bullet points.
- Write as a single professional Close Notes entry suitable for ServiceNow.

`}function te(e){return`

You are a Senior IT Service Desk Engineer.

Generate a professional customer email.

Requirements:

- Create a meaningful email subject.
- Start with a professional greeting.
- Write in clear, polite and professional English.
- Be concise but complete.
- If the user asks for information, politely request it.
- If the user asks for an update, provide a professional update.
- If the user asks for a resolution email, clearly explain the resolution.
- Do not use unnecessary technical jargon.
- Finish with:

Kind regards,

Service Desk

User Request:

${e}

`}async function s(e){let t=await chrome.storage.local.get([`openRouterApiKey`,`openRouterModel`]),n=t.openRouterApiKey;if(!n)throw Error(`OpenRouter API Key is missing.`);let r=t.openRouterModel||`openai/gpt-oss-20b:free`,i=await fetch(`https://openrouter.ai/api/v1/chat/completions`,{method:`POST`,headers:{Authorization:`Bearer ${n}`,"Content-Type":`application/json`,"HTTP-Referer":`https://github.com`,"X-Title":`AI Service Desk Copilot`},body:JSON.stringify({model:r,temperature:.2,max_tokens:1500,messages:[{role:`system`,content:`You are an ITIL v4 ServiceNow Incident Management expert.`},{role:`user`,content:e}]})});if(!i.ok)throw Error(await i.text());return(await i.json()).choices[0].message.content}async function ne(e){console.log(`========== AI DEBUG ==========`),console.log(`FIELDS RECEIVED:`,e),console.log(`FIELD COUNT:`,e?.length);let t=i(e);return console.log(`PROMPT SENT TO OPENROUTER:`),console.log(t),console.log(`==============================`),await s(t)}async function re(e){return await s(a(e))}async function ie(e){return await s(o(e))}async function ae(e){return await s(ee(e))}async function oe(e){return await s(te(e))}var c=`incidentHistory`,l=50;async function u(){return(await chrome.storage.local.get(c))[c]||[]}async function se(e){let t=await u();return t=t.filter(t=>t.number!==e.number),t.unshift({...e,createdAt:new Date().toISOString(),lastUsed:new Date().toISOString(),useCount:1}),t.length>l&&(t=t.slice(0,l)),await chrome.storage.local.set({[c]:t}),t}async function ce(e){let t=await u();t=t.filter(t=>t.number!==e),await chrome.storage.local.set({[c]:t})}function le(e){if(!e)return[];let t=[],n=/# (.*?)\n([\s\S]*?)(?=\n# |\s*$)/g,r;for(;(r=n.exec(e))!==null;)t.push({title:r[1].trim(),content:r[2].trim()});return t.length===0&&t.push({title:`AI Response`,content:e}),t}function ue(){console.log(`===== USING attachment-discovery.js =====`);let e=[],t=new Set,n=document.querySelectorAll(`a[href*='sys_attachment']`);return console.log(`FOUND LINKS:`,n.length),n.forEach(n=>{console.log(`LINK:`,n.innerText,n.href),console.log({text:n.innerText,title:n.title,aria:n.getAttribute(`aria-label`),href:n.href});let r=(n.innerText||``).trim()||n.getAttribute(`title`)||n.getAttribute(`download`)||n.getAttribute(`aria-label`)||`Attachment`;r.startsWith(`Attached by`)||r.startsWith(`Added by`)||r.startsWith(`Uploaded by`)||t.has(r)||(t.add(r),e.push({name:r,url:n.href,selected:!1}))}),console.log(`ATTACHMENTS:`,e),e}var de={DISCOVERED:`discovered`,DOWNLOADING:`downloading`,DOWNLOADED:`downloaded`,PARSING:`parsing`,OCR:`ocr`,EXTRACTING:`extracting`,READY:`ready`,ERROR:`error`},d={PDF:`pdf`,DOCX:`docx`,XLSX:`xlsx`,CSV:`csv`,TXT:`txt`,LOG:`log`,JSON:`json`,XML:`xml`,SQL:`sql`,PNG:`png`,JPG:`jpg`,JPEG:`jpeg`,UNKNOWN:`unknown`};function fe(e={}){return{id:crypto.randomUUID(),sysId:e.sysId||``,name:e.name||``,extension:e.extension||``,mime:e.mime||``,size:e.size||0,url:e.url||``,selected:!0,status:de.DISCOVERED,progress:0,downloaded:!1,parsed:!1,aiReady:!1,hash:``,summary:``,keywords:[],entities:[],document:null}}function f(e=``){return e.split(`.`).pop().toLowerCase()}function pe(e=``){switch(f(e)){case`pdf`:return d.PDF;case`docx`:return d.DOCX;case`xlsx`:return d.XLSX;case`csv`:return d.CSV;case`txt`:return d.TXT;case`log`:return d.LOG;case`json`:return d.JSON;case`xml`:return d.XML;case`sql`:return d.SQL;case`png`:return d.PNG;case`jpg`:return d.JPG;case`jpeg`:return d.JPEG;default:return d.UNKNOWN}}var me=class{constructor(){this.attachments=[]}add(e){let t=fe({...e,extension:f(e.name),category:pe(e.name)});return this.attachments.push(t),t}getAll(){return this.attachments}clear(){this.attachments=[]}getSelected(){return this.attachments.filter(e=>e.selected)}selectAll(){this.attachments.forEach(e=>e.selected=!0)}clearSelection(){this.attachments.forEach(e=>e.selected=!1)}};function he(){return{success:!1,file:null,blob:null,hash:``,error:null,size:0,mime:``}}var ge=new class{async download(e){let t=he();try{let n=await fetch(e.url,{credentials:`include`});if(!n.ok)throw Error(`Download failed`);let r=await n.blob();return t.success=!0,t.blob=r,t.size=r.size,t.mime=r.type,t.file=new File([r],e.name,{type:r.type}),t}catch(e){return t.error=e.message,t}}},p=class{async download(e){return await ge.download(e)}},_e=class{constructor(){this.manager=new me,this.downloader=new p}async load(){this.manager.clear();let e=ue();for(let t of e){let e=this.manager.add(t),n=await this.downloader.download(e);console.log(`=================================`),console.log(`DOWNLOAD RESULT`),console.log(n),console.log(`=================================`),e.download=n}return this.manager.getAll()}};async function ve(e){return await e.text()}function ye(e){let t=(e.name||``).toLowerCase(),n=(e.type||``).toLowerCase(),r=t.includes(`.`)?t.split(`.`).pop():``;return[`png`,`jpg`,`jpeg`,`gif`,`bmp`,`webp`].includes(r)||n.startsWith(`image/`)?{category:`image`,extension:r||n.split(`/`)[1],mime:n}:r===`pdf`?{category:`pdf`,extension:r,mime:n}:r===`docx`?{category:`word`,extension:r,mime:n}:r===`xlsx`||r===`xls`?{category:`excel`,extension:r,mime:n}:r===`eml`?{category:`email`,extension:r,mime:n}:r===`msg`?{category:`msg`,extension:r,mime:n}:r===`zip`?{category:`zip`,extension:r,mime:n}:[`txt`,`log`,`csv`,`json`,`xml`,`html`,`htm`].includes(r)?{category:`text`,extension:r,mime:n}:{category:`unknown`,extension:r,mime:n}}async function be(e){return console.log(`=================================`),console.log(`IMAGE PARSER`),console.log(e.name),console.log(`=================================`),{success:!0,type:`image`,content:``,metadata:{fileName:e.name,mime:e.type,size:e.size},ocr:{status:`pending`,engine:`tesseract`,message:`OCR not integrated yet.`}}}async function xe(e){return console.log(`=================================`),console.log(`PDF PARSER`),console.log(e.name),console.log(`=================================`),{success:!0,type:`pdf`,content:``,metadata:{fileName:e.name,mime:e.type,size:e.size},parser:`pdf`,status:`pending`}}async function Se(e){return console.log(`=================================`),console.log(`DOCX PARSER`),console.log(e.name),console.log(`=================================`),{success:!0,type:`docx`,content:``,metadata:{fileName:e.name,mime:e.type,size:e.size},parser:`docx`,status:`pending`}}async function Ce(e){return console.log(`=================================`),console.log(`EXCEL PARSER`),console.log(e.name),console.log(`=================================`),{success:!0,type:`excel`,content:``,metadata:{fileName:e.name,mime:e.type,size:e.size},parser:`excel`,status:`pending`}}async function we(e){return console.log(`=================================`),console.log(`EMAIL PARSER`),console.log(e.name),console.log(`=================================`),{success:!0,type:`email`,content:``,metadata:{fileName:e.name,mime:e.type,size:e.size},parser:`email`,status:`pending`}}async function Te(e){return console.log(`=================================`),console.log(`MSG PARSER`),console.log(e.name),console.log(`=================================`),{success:!0,type:`msg`,content:``,metadata:{fileName:e.name,mime:e.type,size:e.size},parser:`msg`,status:`pending`}}async function Ee(e){return console.log(`=================================`),console.log(`ZIP PARSER`),console.log(e.name),console.log(`=================================`),{success:!0,type:`zip`,content:``,metadata:{fileName:e.name,mime:e.type,size:e.size},parser:`zip`,status:`pending`}}async function De(e){let t=ye(e);switch(console.log(`========== FILE TYPE ==========`),console.log(t),t.category){case`text`:return{success:!0,type:`text`,content:await ve(e)};case`email`:return await we(e);case`msg`:return await Te(e);case`zip`:return await Ee(e);case`image`:return await be(e);case`pdf`:return await xe(e);case`word`:return await Se(e);case`excel`:return await Ce(e);default:return{success:!1,type:`unknown`,content:``,message:`Unsupported file type`}}}var Oe=class{constructor(){this.similarities=[],this.differences=[],this.conflicts=[],this.missing=[],this.recommendations=[],this.score=0,this.confidence=0}};function m(e=``){return e.toLowerCase().replace(/\s+/g,` `).trim()}function ke(e,t){return e=m(e),t=m(t),e===t?100:e.includes(t)||t.includes(e)?85:0}var Ae=class{compare(e){let t=new Oe;for(let n=0;n<e.length;n++)for(let r=n+1;r<e.length;r++){let i=e[n],a=e[r];if(!i.content?.trim()||!a.content?.trim()){console.log(`Skipping comparison - no extracted content:`,i.name,a.name);continue}let o=ke(i.content,a.content);o>80?t.similarities.push({left:i,right:a,score:o}):t.differences.push({left:i,right:a,score:o})}return t.score=t.similarities.length,t.confidence=t.similarities.length?95:0,t}},h=null,g=null,_=[],je=new _e,v={summary:``,rootCause:``,workNotes:``,closeNotes:``,email:``},y=``,b=`summary`,x=``,S=document.getElementById(`dashboardSection`),C=document.getElementById(`incidentSection`),w=document.getElementById(`aiSection`),T=document.getElementById(`settingsSection`),E=document.getElementById(`incidentContainer`),D=document.getElementById(`aiResponse`),Me=document.getElementById(`currentPage`);document.getElementById(`btnInsertWorkNotes`),document.getElementById(`btnInsertCloseNotes`);var Ne=document.getElementById(`btnMemory`),O=document.getElementById(`memoryContainer`),Pe=document.getElementById(`memorySection`),Fe=document.getElementById(`memorySearch`),k=document.getElementById(`emailTemplatesSection`),A=document.getElementById(`emailTemplatesContainer`),Ie=document.getElementById(`emailSearch`),Le=document.getElementById(`memoryCount`),Re=document.getElementById(`templateCount`),ze=document.getElementById(`favoriteCount`),Be=document.getElementById(`memoryStat`),Ve=document.getElementById(`templateStat`),He=document.getElementById(`favoriteStat`),j=document.getElementById(`recentTemplatesContainer`),Ue=document.getElementById(`btnViewAllTemplates`),M=document.getElementById(`toast`),N=document.getElementById(`aiActionBar`),We=document.getElementById(`btnDiscoverFields`);document.getElementById(`fieldDiscoveryResults`);var Ge=document.getElementById(`discoverStats`);document.getElementById(`discoverSearch`);var Ke=document.getElementById(`discoverTable`),qe=new p,Je=new Ae,P=[];function F(e){M.textContent=e,M.classList.add(`show`),setTimeout(()=>{M.classList.remove(`show`)},2e3)}async function I(){let e=await u(),n=await t();Le.textContent=e.length,Re.textContent=n.length,ze.textContent=`0`}document.addEventListener(`DOMContentLoaded`,Ye);async function Ye(){console.log(`STEP 1`);try{console.log(`STEP 2`),Ze(),N?.classList.add(`hidden`),console.log(`STEP 3`),await $e(),await I(),await L(),await Xe(),await yt(),console.log(`STEP 4`)}catch(e){console.error(`INITIALIZE FAILED`,e)}}async function Xe(){let e=document.getElementById(`attachmentDashboard`);if(e)try{let t=await je.load();if(!t.length){e.innerHTML=`
        <div class="dashboard-empty">
          No attachments found.
        </div>
      `;return}e.innerHTML=t.map(e=>`
          <label class="attachmentRow">
            <input type="checkbox" data-attachment="${e.name}">
            <span>${e.name}</span>
          </label>
        `).join(``)}catch(t){console.error(t),e.innerHTML=`
      <div class="dashboard-empty">
        Failed to load attachments.
      </div>
    `}}function Ze(){document.getElementById(`btnDashboard`)?.addEventListener(`click`,()=>R(`dashboard`)),We?.addEventListener(`click`,wt),document.getElementById(`btnEmailTemplates`)?.addEventListener(`click`,X),document.getElementById(`btnIncident`)?.addEventListener(`click`,()=>R(`incident`)),document.getElementById(`btnCompareAttachments`)?.addEventListener(`click`,Et),document.getElementById(`btnAI`)?.addEventListener(`click`,tt),document.getElementById(`btnSettings`)?.addEventListener(`click`,()=>R(`settings`)),document.getElementById(`btnAnalyze`)?.addEventListener(`click`,H),document.getElementById(`btnSummary`)?.addEventListener(`click`,U),document.getElementById(`btnRootCause`)?.addEventListener(`click`,W),document.getElementById(`btnWorkNotes`)?.addEventListener(`click`,G),document.getElementById(`btnCloseNotes`)?.addEventListener(`click`,K),Ue?.addEventListener(`click`,()=>X()),document.getElementById(`btnSave`)?.addEventListener(`click`,gt),document.getElementById(`themeSelect`)?.addEventListener(`change`,vt),document.getElementById(`btnCopyAI`)?.addEventListener(`click`,st),document.getElementById(`btnRegenerateAI`)?.addEventListener(`click`,ct),document.getElementById(`btnInsertWorkNotes`)?.addEventListener(`click`,at),document.getElementById(`btnInsertCloseNotes`)?.addEventListener(`click`,ot),Ne?.addEventListener(`click`,Y),document.getElementById(`viewSummary`)?.addEventListener(`click`,bt),document.getElementById(`viewRootCause`)?.addEventListener(`click`,xt),document.getElementById(`viewWorkNotes`)?.addEventListener(`click`,St),document.getElementById(`viewCloseNotes`)?.addEventListener(`click`,Ct),document.getElementById(`btnGenerateEmail`)?.addEventListener(`click`,lt),Be?.addEventListener(`click`,()=>Y()),Ve?.addEventListener(`click`,()=>X()),He?.addEventListener(`click`,()=>{F(`Favorites coming soon.`)}),document.getElementById(`btnSaveEmailTemplate`)?.addEventListener(`click`,ut),Fe?.addEventListener(`input`,async e=>{let t=e.target.value.trim().toLowerCase(),n=await u();if(!t){Y(n);return}Y(n.filter(e=>(e.number||``).toLowerCase().includes(t)||(e.shortDescription||``).toLowerCase().includes(t)||(e.assignmentGroup||``).toLowerCase().includes(t)||(e.assignedTo||``).toLowerCase().includes(t)||(e.category||``).toLowerCase().includes(t)||(e.subcategory||``).toLowerCase().includes(t)))}),Ie?.addEventListener(`input`,async e=>{let n=e.target.value.trim().toLowerCase();X((await t()).filter(e=>JSON.stringify(e).toLowerCase().includes(n)))})}async function L(){let e=await t();if(j.innerHTML=``,!e.length){j.innerHTML=`

            <div class="empty-state">

                No saved templates.

            </div>

        `;return}e.slice(-3).reverse().forEach(e=>{j.innerHTML+=`

                <div
                    class="recentTemplate"
                    data-id="${e.id}">

                    📧 ${e.title}

                </div>

            `}),document.querySelectorAll(`.recentTemplate`).forEach(e=>{e.addEventListener(`click`,()=>{Qe(e.dataset.id)})})}async function Qe(e){let n=(await t()).find(t=>t.id===e);n&&(await navigator.clipboard.writeText(n.email),F(`📋 Template copied to clipboard`))}async function $e(){let[e]=await chrome.tabs.query({active:!0,currentWindow:!0});e&&(Me.textContent=e.url,chrome.runtime.sendMessage({type:`ENSURE_CONTENT_SCRIPT`,tabId:e.id},t=>{if(!t?.success){console.error(`Unable to initialize content script.`);return}chrome.tabs.sendMessage(e.id,{type:`GET_ATTACHMENTS`},e=>{if(console.log(`GET_ATTACHMENTS RESPONSE:`,e),chrome.runtime.lastError){console.error(chrome.runtime.lastError);return}let t=document.getElementById(`attachmentDashboard`);if(!t)return;let n=e?.attachments||[];_=n;let r=document.getElementById(`btnCompareAttachments`);if(r&&(r.disabled=n.length<2),!n.length){t.innerHTML=`<div class="dashboard-empty">No attachments found.</div>`;return}t.innerHTML=n.map((e,t)=>`
                <label class="attachmentRow">
    <input
        type="checkbox"
        class="attachmentCheckbox"
        data-index="${t}">
    <span>📎 ${e.name}</span>
</label>
              `).join(``)})}))}function R(e){switch(S?.classList.add(`hidden`),C?.classList.add(`hidden`),w?.classList.add(`hidden`),Pe?.classList.add(`hidden`),T?.classList.add(`hidden`),k?.classList.add(`hidden`),e){case`dashboard`:S?.classList.remove(`hidden`);break;case`incident`:C?.classList.remove(`hidden`);break;case`ai`:w?.classList.remove(`hidden`);break;case`memory`:Pe?.classList.remove(`hidden`);break;case`emailTemplates`:k?.classList.remove(`hidden`);break;case`settings`:T?.classList.remove(`hidden`)}}function z(e){x=e,B()}function B(){let e=document.getElementById(`btnInsertWorkNotes`),t=document.getElementById(`btnInsertCloseNotes`),n=document.getElementById(`btnSaveEmailTemplate`);switch(e?.classList.add(`hidden`),t?.classList.add(`hidden`),n?.classList.add(`hidden`),x){case`workNotes`:e?.classList.remove(`hidden`);break;case`closeNotes`:t?.classList.remove(`hidden`);break;case`email`:n?.classList.remove(`hidden`)}}function V(){N?.classList.remove(`hidden`),B()}function et(){N?.classList.add(`hidden`)}function tt(){R(`ai`),y?(J(y),V()):et()}async function H(){try{let[e]=await chrome.tabs.query({active:!0,currentWindow:!0});if(!e){alert(`No active tab found.`);return}let t=await chrome.runtime.sendMessage({type:`ENSURE_CONTENT_SCRIPT`,tabId:e.id});if(!t||!t.success){alert(`Unable to inject content script.`);return}await new Promise(e=>setTimeout(e,300));let n=await chrome.tabs.sendMessage(e.id,{type:`ANALYZE_PAGE`});if(console.log(`Incident Response:`,n),console.log(`========== SIDE PANEL RESPONSE ==========`),console.log(n),console.log(`success:`,n?.success),console.log(`parsedRecord:`,n?.parsedRecord),console.log(`record:`,n?.record),console.log(`incident:`,n?.incident),console.log(`context:`,n?.context),console.log(`========================================`),console.log(`========== RESPONSE ==========`),console.log(n),console.log(`response.record =`,n.record),console.log(`response.parsedRecord =`,n.parsedRecord),console.log(`response.incident =`,n.incident),console.log(`==============================`),!n||!n.success){alert(`Unable to read ServiceNow record.`);return}if(!n.parsedRecord&&!n.record){alert(`No supported ServiceNow record found.`);return}console.log(`========== FULL RESPONSE ==========`),console.log(n),console.log(`==================================`);let r=n.parsedRecord||{record:n.record,incident:n.incident,page:n.page,text:n.text,extractedFields:n.extractedFields||[],fieldCount:n.fieldCount||0};h={...r.incident||{},fields:n.context?.fields?.length?n.context.fields:r.extractedFields||[],fieldCount:n.context?.fieldCount??r.fieldCount??r.extractedFields?.length??0},g=n.recordModel,console.log(`========== RECORD MODEL ==========`),console.log(g),window.recordModel=g,console.log(`========== PARSED RECORD ==========`),console.log(r),console.log(`parsedRecord keys:`,Object.keys(r)),console.log(`record:`,r.record),console.log(`context:`,n.context),console.log(`context.fields:`,n.context.fields),console.log(`context.fieldCount:`,n.context.fieldCount),console.log(`========== AI CONTEXT ==========`),console.log(n.context),console.log(`========== INCIDENT FIELDS ==========`),console.table(r.extractedFields.map(e=>({name:e.name,value:e.value}))),console.log(`====================================`),console.log(`Current Incident:`,h),h?console.log(`Incident Fields:`,h.fields):console.log(`No incident object returned.`),rt(),R(`incident`)}catch(e){console.error(e),alert(e.message)}}function nt(e){let t=e=>(e||``).toLowerCase().replace(/\s+/g,``).replace(/[()/_.-]/g,``).trim();return h.fields.find(n=>{let r=[n.name,n.id,n.originalName].filter(Boolean).map(t);return e.some(e=>r.includes(t(e)))})}function rt(){if(E.innerHTML=``,!h||!h.fields||h.fields.length===0){E.innerHTML=`
            <div class="empty-state">
                No incident information found.
            </div>
        `;return}console.log(`========== ALL FIELD NAMES ==========`),h.fields.forEach(e=>{console.log(e.name,`=>`,e.value)}),console.log(`=====================================`),[{title:`📋 General Information`,fields:[{title:`Number`,aliases:[`number`]},{title:`Caller`,aliases:[`caller`,`caller id`,`requested by`,`requested for`,`requestedFor`]},{title:`Company`,aliases:[`company`]},{title:`Location`,aliases:[`location`,`site`]},{title:`Department`,aliases:[`department`]},{title:`Country`,aliases:[`country`]},{title:`Time Zone`,aliases:[`time zone`,`timezone`,`timeZone`]}]},{title:`👨‍💻 Assignment`,fields:[{title:`Opened`,aliases:[`opened`,`opened at`,`requested by date`,`openedAt`]},{title:`Opened By`,aliases:[`opened by`,`openedBy`]},{title:`Assignment Group`,aliases:[`assignment group`,`assignmentGroup`]},{title:`Assigned To`,aliases:[`assigned to`,`assignedTo`]},{title:`State`,aliases:[`state`]},{title:`Substate`,aliases:[`substate`,`subState`]}]},{title:`⚡ Priority & Classification`,fields:[{title:`Priority`,aliases:[`priority`]},{title:`Impact`,aliases:[`impact`,`risk`]},{title:`Urgency`,aliases:[`urgency`]},{title:`Business Service`,aliases:[`business service`,`businessService`]},{title:`Configuration Item`,aliases:[`configuration item`,`configurationItem`,`cmdb ci`]},{title:`Category`,aliases:[`category`,`change type`,`catalog item`,`catalogItem`]},{title:`Subcategory`,aliases:[`subcategory`,`sub category`,`category type`,`subCategory`]}]},{title:`📝 Description`,fields:[{title:`Short Description`,aliases:[`short description`,`shortDescription`]},{title:`Description`,aliases:[`description`]}]},{title:`📒 Notes`,fields:[{title:`Work Notes`,aliases:[`work notes`,`workNotes`]},{title:`Additional Comments`,aliases:[`additional comments`,`additionalComments`,`comments`]}]},{title:`✅ Closure`,fields:[{title:`Close Code`,aliases:[`close code`,`completion code`,`closure code`,`closeCode`]},{title:`Close Notes`,aliases:[`close notes`,`closeNotes`]}]}].forEach(e=>{console.log(`Rendering group:`,e.title);let t=document.createElement(`div`);t.className=`incident-card`,t.innerHTML=`
            <div class="incident-card-title">
                ${e.title}
            </div>
        `;let n=!1;e.fields.forEach(e=>{console.log(`Looking for:`,e.title);let r=nt(e.aliases);console.log(`Matched:`,r),r&&(n=!0,t.innerHTML+=`

<div class="incidentField">

    <div class="fieldHeader">

        <div class="fieldIcon">📌</div>

        <div class="fieldTitle">

            ${e.title}

        </div>

    </div>

    <div class="fieldContent">

        ${Z(r.value)}

    </div>

</div>

`)}),n&&E.appendChild(t)})}function it(){if(!h||!h.fields)return null;let e={};return h.fields.forEach(t=>{e[t.name]=t.value}),{number:e.number||``,shortDescription:e.shortDescription||``,description:e.description||``,caller:e.caller||``,category:e.category||``,subcategory:e.subcategory||``,priority:e.priority||``,impact:e.impact||``,urgency:e.urgency||``,state:e.state||``,assignmentGroup:e.assignmentGroup||``,assignedTo:e.assignedTo||``,summary:v.summary||``,businessImpact:v.businessImpact||``,rootCause:v.rootCause||``,resolutionSteps:v.resolutionSteps||``,workNotes:v.workNotes||``,closeNotes:v.closeNotes||``,priorityRecommendation:v.priorityRecommendation||``}}async function U(){if(h||await H(),h){b=`summary`,R(`ai`),q();try{let e=await ne(h.fields);y=e,le(e).forEach(e=>{switch(e.title.toLowerCase()){case`incident summary`:v.summary=e.content;break;case`business impact`:v.businessImpact=e.content;break;case`root cause`:v.rootCause=e.content;break;case`resolution steps`:v.resolutionSteps=e.content;break;case`suggested assignment group`:v.assignmentGroup=e.content;break;case`work notes`:v.workNotes=e.content;break;case`close notes`:v.closeNotes=e.content;break;case`priority recommendation`:v.priorityRecommendation=e.content}}),console.log(`AI Parsed Sections:`,v),z(`summary`),J(e),V(),$(`viewSummary`)}catch(e){console.error(e),D.innerHTML=`

            <div class="ai-card error">

                <h3>AI Error</h3>

                <p>${Z(e.message)}</p>

            </div>

        `}}}async function W(){if(h||await H(),h){if(b=`root`,v.rootCause){xt();return}R(`ai`),q();try{let e=await re(h.fields);v.rootCause=e,y=e,z(`summary`),J(e),V()}catch(e){console.error(e)}}}async function G(){if(h||await H(),h){if(b=`worknotes`,v.workNotes){St();return}R(`ai`),q();try{let e=await ie(h.fields);v.workNotes=e,y=e,z(`summary`),J(e),V()}catch(e){console.error(e)}}}async function K(){if(h||await H(),h){if(b=`closeNotes`,v.closeNotes){Ct();return}R(`ai`),q();try{let e=await ae(h.fields);v.closeNotes=e,y=e,z(`summary`),J(e),V()}catch(e){console.error(e)}}}function q(){D.innerHTML=`

        <div class="loading-box">

            <div class="loader"></div>

            <p>AI is analyzing the incident...</p>

        </div>

    `}function J(e){console.log(JSON.stringify(e)),e=e.replace(/\r/g,``).replace(/\uFEFF/g,``).replace(/^\s+/,``).replace(/\n{3,}/g,`

`);let t=e.split(`
`),n=``,r=!1;for(let e of t)if(e=Z(e.replace(/\uFEFF/g,``).trim()),e){if(/^#+\s/.test(e)){r&&(n+=`
                    </div>
                </div>
                `),n+=`
                <div class="aiSection">

                    <div class="aiSectionTitle">

                        ${e.replace(/^#+\s*/,``)}

                    </div>

                    <div class="aiSectionContent">
            `,r=!0;continue}if(e=e.replace(/\*\*(.*?)\*\*/g,`<strong>$1</strong>`),/^\d+\./.test(e)){n+=`
                <div class="aiStep">

                    ${e}

                </div>
            `;continue}if(e.startsWith(`- `)||e.startsWith(`* `)){n+=`
                <div class="aiBullet">

                    ✔ ${e.substring(2)}

                </div>
            `;continue}n+=`
            <p>

                ${e}

            </p>
        `}r&&(n+=`
                </div>
            </div>
        `),D.innerHTML=`
        <div class="aiResultCard">

            <div class="aiResultHeader">

                🤖 AI Copilot Response

            </div>

            <div class="aiResultBody">

                ${n}

            </div>

        </div>
    `}async function at(){let[e]=await chrome.tabs.query({active:!0,currentWindow:!0});e&&(console.log(`Work Notes to insert:`),console.log(v.workNotes),chrome.tabs.sendMessage(e.id,{type:`INSERT_WORK_NOTES`,text:v.workNotes},async e=>{if(console.log(e),!e||!e.success){alert(e?.error||`Unable to insert Close Notes.`);return}try{let e=it();e&&(await se(e),console.log(`Incident saved to AI Memory:`,e.number))}catch(e){console.error(`Unable to save incident history`,e)}F(`Work Notes inserted successfully.`)}))}async function ot(){let[e]=await chrome.tabs.query({active:!0,currentWindow:!0});e&&(console.log(`Close Notes to insert:`),console.log(v.closeNotes),chrome.tabs.sendMessage(e.id,{type:`INSERT_CLOSE_NOTES`,text:v.closeNotes},e=>{if(console.log(e),!e||!e.success){alert(e?.error||`Unable to insert Close Notes.`);return}F(`Close Notes inserted successfully.`)}))}async function st(){if(y)try{await navigator.clipboard.writeText(y),F(`AI response copied.`)}catch(e){console.error(e)}}async function ct(){switch(b){case`summary`:await U();break;case`root`:await W();break;case`worknotes`:await G();break;case`closeNotes`:await K()}}async function lt(){let e=document.getElementById(`emailPrompt`).value.trim();if(!e){alert(`Please enter an email request.`);return}R(`ai`),q();try{let t=await oe(e);y=t,z(`email`),J(t),V()}catch(e){console.error(e),alert(e.message)}}async function ut(){if(!y){alert(`Generate an email first.`);return}let e=prompt(`Enter Category:`,`General`);if(!e)return;let t=prompt(`Template Name:`,`New Email Template`);t&&(await n({id:Date.now().toString(),title:t,category:e,prompt:document.getElementById(`emailPrompt`).value,email:y,created:new Date().toISOString()}),F(`✅ Template saved`))}async function Y(e=null){R(`memory`);let t=e||await u(),n=t;if(O.innerHTML=``,!t||t.length===0){O.innerHTML=`

            <div class="empty-state">

                No AI Memory available.

            </div>

        `;return}n.forEach(e=>{O.innerHTML+=`

            <div class="historyCard">

                <div class="historyNumber">

                    ${e.number}

                </div>

                <div class="historyTitle">

                    ${e.shortDescription||`No Description`}

                </div>

                <div class="historyMeta">

                    ${e.assignmentGroup||`Unassigned`}
                    •
                    Priority ${e.priority||`-`}

                </div>

                <div class="historyButtons">

                    <button
    class="actionButton viewMemory"
    data-number="${e.number}">

    👁 View

</button>

                <button
    class="actionButton reuseMemory"
    data-number="${e.number}">

    ♻ Reuse

</button>

                    <button
    class="actionButton deleteMemory"
    data-number="${e.number}">

    🗑 Delete

</button>

                </div>

            </div>

        `}),document.querySelectorAll(`.viewMemory`).forEach(e=>{e.addEventListener(`click`,()=>{pt(e.dataset.number)})}),document.querySelectorAll(`.reuseMemory`).forEach(e=>{e.addEventListener(`click`,()=>{mt(e.dataset.number)})}),document.querySelectorAll(`.deleteMemory`).forEach(e=>{e.addEventListener(`click`,()=>{ht(e.dataset.number)})})}async function X(e=null){R(`emailTemplates`);let n=e||await t();if(A.innerHTML=``,!n.length){A.innerHTML=`

            <div class="empty-state">

                No saved email templates.

            </div>

        `;return}n.forEach(e=>{A.innerHTML+=`

            <div class="historyCard">

                <div class="historyNumber">

                    ${e.category}

                </div>

                <div class="historyTitle">

                    ${e.title}

                </div>

                <div class="historyMeta">

                    ${new Date(e.created).toLocaleString()}

                </div>

                <div class="historyButtons">

                    <button
                        class="actionButton copyEmailTemplate"
                        data-id="${e.id}">

                        📋 Copy

                    </button>

                    <button
                        class="actionButton deleteEmailTemplate"
                        data-id="${e.id}">

                        🗑 Delete

                    </button>

                </div>

            </div>

        `}),document.querySelectorAll(`.copyEmailTemplate`).forEach(e=>{e.addEventListener(`click`,()=>{dt(e.dataset.id)})}),document.querySelectorAll(`.deleteEmailTemplate`).forEach(e=>{e.addEventListener(`click`,()=>{ft(e.dataset.id)})})}async function dt(e){let n=(await t()).find(t=>t.id===e);if(!n){F(`⚠️ Template not found.`);return}await navigator.clipboard.writeText(n.email),F(`📋 Email copied`)}async function ft(e){confirm(`Delete this email template?`)&&(await r(e),await X(),await L(),await I(),F(`🗑 Template deleted`))}async function pt(e){let t=(await u()).find(t=>t.number===e);t&&(y=t.summary||``,D.innerHTML=``,t.summary&&(D.innerHTML+=`

            <div class="ai-card">

                <h3>Incident Summary</h3>

                <p>${Z(t.summary)}</p>

            </div>

        `),t.rootCause&&(D.innerHTML+=`

            <div class="ai-card">

                <h3>Root Cause</h3>

                <p>${Z(t.rootCause)}</p>

            </div>

        `),t.workNotes&&(D.innerHTML+=`

            <div class="ai-card">

                <h3>Work Notes</h3>

                <pre>${Z(t.workNotes)}</pre>

            </div>

        `),t.closeNotes&&(D.innerHTML+=`

            <div class="ai-card">

                <h3>Close Notes</h3>

                <pre>${Z(t.closeNotes)}</pre>

            </div>

        `),R(`ai`))}async function mt(e){let t=(await u()).find(t=>t.number===e);t&&(v.summary=t.summary||``,v.rootCause=t.rootCause||``,v.workNotes=t.workNotes||``,v.closeNotes=t.closeNotes||``,y=`# Incident Summary

${v.summary}`,R(`ai`),bt())}async function ht(e){confirm(`Delete AI Memory for ${e} ?`)&&(await ce(e),await Y())}async function gt(){let e=document.getElementById(`apiKey`)?.value?.trim(),t=document.getElementById(`modelName`)?.value?.trim();await chrome.storage.local.set({openRouterApiKey:e,openRouterModel:t}),F(`Settings Saved.`)}async function _t(){let e=await chrome.storage.local.get([`openRouterApiKey`,`openRouterModel`]);document.getElementById(`apiKey`)&&(document.getElementById(`apiKey`).value=e.openRouterApiKey||``),document.getElementById(`modelName`)&&(document.getElementById(`modelName`).value=e.openRouterModel||`openai/gpt-oss-20b:free`)}function Z(e){return e?e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#039;`):``}async function Q(e){document.documentElement.setAttribute(`data-theme`,e),await chrome.storage.local.set({selectedTheme:e})}async function vt(e){let t=e.target.value;await Q(t)}async function yt(){let e=(await chrome.storage.local.get([`selectedTheme`])).selectedTheme||`microsoft`,t=document.getElementById(`themeSelect`);t&&(t.value=e),await Q(e)}function $(e){document.querySelectorAll(`.aiViewTabs .secondaryButton`).forEach(e=>e.classList.remove(`active`)),document.getElementById(e)?.classList.add(`active`)}function bt(){z(`summary`),$(`viewSummary`),v.summary&&(y=`# Incident Summary

${v.summary}`,J(y),V())}function xt(){z(`rootCause`),$(`viewRootCause`),v.rootCause&&(y=`# Root Cause

${v.rootCause}`,J(y),V())}function St(){z(`workNotes`),$(`viewWorkNotes`),v.workNotes&&(y=`# Work Notes

${v.workNotes}`,J(y),V())}function Ct(){z(`closeNotes`),$(`viewCloseNotes`),v.closeNotes&&(y=`# Close Notes

${v.closeNotes}`,J(y),V())}(async()=>{await _t(),await yt()})();async function wt(){let[e]=await chrome.tabs.query({active:!0,currentWindow:!0});if(!e){F(`No active tab.`);return}let t=await chrome.runtime.sendMessage({type:`ENSURE_CONTENT_SCRIPT`,tabId:e.id});if(!t||!t.success){F(`Unable to inject content script.`);return}await new Promise(e=>setTimeout(e,300));try{let t=await chrome.tabs.sendMessage(e.id,{type:`DISCOVER_FIELDS`});console.log(`DISCOVER RESPONSE:`),console.log(t),console.log(`FIELDS:`),console.log(t.fields),console.log(`COUNT:`),console.log(t.fields?.length),Tt(t.fields),F(`Found ${t.fields.length} fields`)}catch(e){console.error(e),F(e.message)}}function Tt(e){console.log(`RENDER RECEIVED:`),console.log(e),console.log(`RENDER COUNT:`),console.log(e?.length),Ge.innerHTML=`
        <b>Total Fields:</b> ${e.length}
    `,Ke.innerHTML=``,e.forEach(e=>{Ke.innerHTML+=`

            <div class="discoverRow">

                <div class="discoverLabel">
                    ${e.name||e.id}
                </div>

                <div class="discoverValue">
                    ${e.value}
                </div>

            </div>

        `})}async function Et(){let e=[...document.querySelectorAll(`.attachmentCheckbox:checked`)].map(e=>{let t=Number(e.dataset.index);return _[t]});if(e.length<2){F(`Select at least two attachments.`);return}P=[],F(`Downloading attachments...`);for(let t of e){console.log(`Downloading:`,t.name),console.log(`ATTACHMENT OBJECT`),console.log(t),console.log(`ATTACHMENT URL:`,t.url);let e=await qe.download(t),n=null;e.success&&(n=await De(e.file)),P.push({attachment:t,result:e,parsed:n}),console.log(e)}console.log(`=================================`),console.log(`DOWNLOADED ATTACHMENTS`),console.table(P),P.forEach(e=>{console.log(`=================================`),console.log(`FILE:`,e.attachment.name),console.log(`DOWNLOAD RESULT`),console.dir(e.result),console.log(`====================================`),console.log(`FILE:`,e.attachment.name),console.log(`PARSED JSON`),console.log(JSON.stringify(e.parsed,null,2)),console.log(`====================================`),console.log(`=================================`)}),console.log(`=================================`),F(`Preparing comparison...`);let t=P.filter(e=>e.parsed?.success).map(e=>({name:e.attachment.name,type:e.parsed.type,content:e.parsed.content})),n=await Je.compare(t);console.log(`COMPARISON RESULT`),console.log(n),F(`Comparison engine ready.`)}