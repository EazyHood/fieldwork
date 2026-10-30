import {validateProject,planProject,buildHandoffMarkdown,buildCalendarICS,validateDate,parseCriteriaList} from './planner.mjs';
import {exampleProject,blankProject,localDate} from './sample.mjs';

const $ = id => document.getElementById(id);
const el = (tag,className,text) => {const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
const id = () => crypto.randomUUID();
const duration = minutes => minutes >=60 ? `${Math.floor(minutes/60)}h${minutes%60?` ${minutes%60}m`:''}` : `${minutes}m`;
const niceDate = value => new Intl.DateTimeFormat('en',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(`${value}T12:00:00Z`));
let today=localDate(), data=exampleProject(today), currentView='evidence', synthetic=true, dirty=false, history=[], onSubmit=null, opener=null;
$('planning-date').value=today;
function notify(text,error=false){$('notice').textContent=text;$('notice').classList.toggle('error',error);}
function button(text,className,action){const node=el('button',className,text);node.type='button';node.addEventListener('click',action);return node;}
function mutate(change,description){
  const next=structuredClone(data);change(next);const checked=validateProject(next);
  history.push({data:structuredClone(data),synthetic});if(history.length>20)history.shift();
  data=structuredClone(checked);dirty=true;render();notify(description);
}
function replace(next,isSynthetic,description){
  const checked=validateProject(next);history.push({data:structuredClone(data),synthetic});if(history.length>20)history.shift();
  data=structuredClone(checked);synthetic=isSynthetic;dirty=true;render();notify(description);
}
function safely(action){try{action();}catch(error){notify(error.message,true);}}
function heading(title,description,actionLabel,action,actionId,extra){const node=el('div','view-heading');const text=el('div');text.append(el('h2','',title),el('p','',description));node.append(text);if(actionLabel){const main=button(actionLabel,'secondary',action);if(actionId)main.id=actionId;if(extra){const group=el('div','heading-actions');group.append(...extra,main);node.append(group);}else node.append(main);}return node;}
function field(name,label,type,value,options,help){
  const wrapper=el('div','dialog-field'),caption=el('label','',label);caption.htmlFor=`editor-field-${name}`;
  let input;
  if(type==='select'){input=el('select');for(const option of options){const opt=el('option','',option.label);opt.value=option.value;input.append(opt);}}
  else if(type==='textarea') input=el('textarea'); else{input=el('input');input.type=type;}
  input.id=`editor-field-${name}`;input.name=name;
  if(type==='checkbox'){input.checked=Boolean(value);caption.className='check-label';caption.prepend(input);wrapper.append(caption);}
  else{input.value=String(value??'');input.required=true;if(type==='number'){input.min='1';input.max='10080';input.step='1';}if(type==='text')input.maxLength=300;if(type==='textarea'){input.maxLength=2000;input.required=false;}wrapper.append(caption,input);}
  if(help)wrapper.append(el('p','',help));$('dialog-fields').append(wrapper);return input;
}
function openEditor(title,build,submit){opener=document.activeElement?.id||null;$('dialog-title').textContent=title;$('dialog-fields').replaceChildren();$('dialog-error').textContent='';onSubmit=submit;build();$('editor-dialog').showModal();}
function selectMembers(){return data.members.map(m=>({value:m.id,label:m.name}));}
function selectCriteria(){return data.criteria.map(c=>({value:c.id,label:c.title}));}
function editProject(){openEditor('Project details',()=>{field('title','Project title','text',data.project.title).maxLength=160;field('deadline','Last planning day','date',data.project.deadline,null,'The plan includes this date. Check the actual submission time separately.');},form=>mutate(next=>{next.project.title=form.get('title');next.project.deadline=form.get('deadline');},'Project details updated. The plan was recalculated.'));}
function editCriterion(criterion){openEditor(criterion?'Edit criterion':'Add a rubric criterion',()=>{field('title','What must the project demonstrate?','text',criterion?.title??'');field('required','Required for the handoff','checkbox',criterion?.required??true);},form=>mutate(next=>{const value={id:criterion?.id??id(),title:form.get('title'),required:form.has('required')};if(criterion){if(value.title!==criterion.title||value.required!==criterion.required)for(const evidence of next.evidence.filter(e=>e.criterionId===criterion.id))evidence.verified=false;next.criteria[next.criteria.findIndex(c=>c.id===criterion.id)]=value;}else next.criteria.push(value);},'Rubric updated. Changed criteria require a fresh review of their evidence.'));}
function isStarterRubric(next){return next.criteria.length===1&&next.criteria[0].id==='first'&&next.criteria[0].title==='Demonstrate the core result'&&!next.tasks.some(t=>t.criterionId==='first')&&!next.evidence.some(e=>e.criterionId==='first');}
function pasteCriteria(){openEditor('Paste a checklist',()=>{const area=field('criteria-text','Paste one criterion per line','textarea','',null,'Copy the list from your syllabus or the contest page. Bullets, numbers and checkboxes are removed. End a line with “(optional)” to mark it optional. Lines already in the rubric are skipped.');area.maxLength=60000;area.rows=10;area.autofocus=true;area.required=true;area.spellcheck=false;},form=>{const {criteria,skipped}=parseCriteriaList(form.get('criteria-text'),data.criteria.map(c=>c.title));if(!criteria.length)throw new Error(skipped.length?'Every line is already in the rubric.':'Paste at least one line of text.');const starter=isStarterRubric(data);mutate(next=>{if(starter)next.criteria=[];for(const criterion of criteria)next.criteria.push({id:id(),...criterion});},`Added ${criteria.length} ${criteria.length===1?'criterion':'criteria'} from your list${skipped.length?`; skipped ${skipped.length} already in the rubric`:''}.${starter?' The empty starter criterion was replaced.':''} Undo is available.`);});}
function editEvidence(criterionId,evidence){openEditor(evidence?'Edit evidence':'Record evidence',()=>{field('title','Evidence title','text',evidence?.title??'');field('location','File location or link','text',evidence?.location??'',null,'A reference only: no file is uploaded or opened.').maxLength=2000;field('note','What should a reviewer check?','textarea',evidence?.note??'');const reviewed=field('verified','I have opened and checked this evidence against the criterion','checkbox',evidence?.verified??false,null,'Editing evidence clears its review flag. Mark it again only after checking the updated reference.');for(const name of ['title','location','note'])document.getElementById('editor-field-'+name).addEventListener('input',()=>{reviewed.checked=false;});},form=>mutate(next=>{const value={id:evidence?.id??id(),criterionId,title:form.get('title'),location:form.get('location'),note:form.get('note'),verified:form.has('verified')};if(evidence)next.evidence[next.evidence.findIndex(e=>e.id===evidence.id)]=value;else next.evidence.push(value);},'Evidence recorded. A review flag represents your team’s own check.'));}
function editTask(task){openEditor(task?'Edit task':'Add a task',()=>{field('title','Task','text',task?.title??'');field('criterion','Rubric criterion','select',task?.criterionId??data.criteria[0].id,selectCriteria());field('owner','Owner','select',task?.ownerId??data.members[0].id,selectMembers());field('minutes','Estimated remaining effort (minutes)','number',task?.minutes??60,null,'Tasks may be split over days; your list order sets planning priority.');field('done','Task is done','checkbox',task?.status==='done');},form=>mutate(next=>{const value={id:task?.id??id(),title:form.get('title'),criterionId:form.get('criterion'),ownerId:form.get('owner'),minutes:Number(form.get('minutes')),status:form.has('done')?'done':'todo'};if(task)next.tasks[next.tasks.findIndex(t=>t.id===task.id)]=value;else next.tasks.push(value);},'Task saved. Daily workload was recalculated.'));}
function editMember(member){openEditor(member?'Edit team member':'Add a team member',()=>field('name','Display name','text',member?.name??'').maxLength=120,form=>mutate(next=>{if(member)next.members.find(m=>m.id===member.id).name=form.get('name');else next.members.push({id:id(),name:form.get('name')});},'Team updated. No invitation was sent.'));}
function editCapacity(memberId,entry){openEditor('Set daily capacity',()=>{field('owner','Team member','select',memberId??data.members[0].id,selectMembers());field('date','Available day','date',entry?.date??today);const minutes=field('minutes','Remaining minutes available that day','number',entry?.minutes??60,null,'Exclude time already spent. For an existing person/day this replaces, rather than adds to, the total.');minutes.min='0';minutes.max='1440';},form=>mutate(next=>{const memberId=form.get('owner'),date=form.get('date');if(entry)next.capacity=next.capacity.filter(c=>!(c.memberId===entry.memberId&&c.date===entry.date));next.capacity=next.capacity.filter(c=>!(c.memberId===memberId&&c.date===date));next.capacity.push({memberId,date,minutes:Number(form.get('minutes'))});},'Daily capacity saved. Work outside the planning window is excluded.'));}
function renderEvidence(plan){
  const view=$('view');const paste=button('Paste a checklist','secondary',pasteCriteria);paste.id='paste-criteria';view.append(heading('A finished task needs a proof.','Connect each rubric criterion to evidence your team can actually review. A completed task does not create an evidence check.','+ Add criterion',()=>editCriterion(),'add-criterion',[paste]));
  plan.coverage.forEach((coverage,index)=>{
    const criterion=data.criteria.find(c=>c.id===coverage.criterionId),row=el('article','criterion'),meta=el('div','criterion-meta'),info=el('div');
    meta.append(el('span','criterion-index',String(index+1).padStart(2,'0')));
    info.append(el('h3','',criterion.title),el('p','',`${criterion.required?'Required':'Optional'} · ${coverage.tasksDone}/${coverage.tasksTotal} tasks done`),el('span',`badge ${coverage.status}`,{missing:'Missing evidence',unchecked:'Needs your review',covered:'Team reviewed'}[coverage.status]));
    const actions=el('div','inline-actions');actions.append(button('Edit','text-button',()=>editCriterion(criterion)),button('Remove','text-button',()=>safely(()=>{
      if(data.criteria.length===1)throw new Error('Keep at least one criterion in the project.');
      if(data.tasks.some(t=>t.criterionId===criterion.id)||data.evidence.some(e=>e.criterionId===criterion.id))throw new Error('Remove or reassign this criterion’s tasks and evidence before removing it.');
      mutate(next=>next.criteria=next.criteria.filter(c=>c.id!==criterion.id),'Criterion removed. Undo is available.');
    })));info.append(actions);meta.append(info);row.append(meta);
    const evidenceList=el('div');const entries=data.evidence.filter(e=>e.criterionId===criterion.id);
    if(!entries.length)evidenceList.append(el('div','missing-box',coverage.tasksTotal>0&&coverage.tasksDone===coverage.tasksTotal?'The work is marked done, but there is no evidence for this criterion.':'No evidence recorded yet. Add a file location or link, then review it.'));
    for(const entry of entries){
      const card=el('div','evidence-card');card.append(el('h4','',entry.title),el('div','location',entry.location));if(entry.note)card.append(el('p','note',entry.note));
      const bottom=el('div','evidence-bottom'),checkLabel=el('label','check-label'),check=el('input');check.type='checkbox';check.checked=entry.verified;check.id=`review-${entry.id}`;checkLabel.append(check,document.createTextNode('Reviewed by our team'));check.addEventListener('change',()=>safely(()=>mutate(next=>next.evidence.find(e=>e.id===entry.id).verified=check.checked,'Review flag updated. Fieldwork has not independently checked the evidence.')));
      bottom.append(checkLabel,button('Edit','text-button',()=>editEvidence(criterion.id,entry)),button('Remove','text-button',()=>safely(()=>mutate(next=>next.evidence=next.evidence.filter(e=>e.id!==entry.id),'Evidence reference removed. No source file was deleted.'))));card.append(bottom);evidenceList.append(card);
    }
    evidenceList.append(button('+ Record evidence','text-button add-evidence',()=>editEvidence(criterion.id)));row.append(evidenceList);view.append(row);
  });
}
function renderTasks(plan){
  const view=$('view');view.append(heading('Plan the work that remains.','Tasks are scheduled in this list order, using only their owner’s available days. Reorder a task to change its priority.','+ Add task',()=>editTask(),'add-task'));
  if(!data.tasks.length){view.append(el('p','empty','No tasks yet. Add the work needed to produce and review your evidence.'));return;}
  const list=el('div','tasks-list');
  data.tasks.forEach((task,index)=>{const row=el('article',`task-row ${task.status==='done'?'done':''}`),check=el('input');check.type='checkbox';check.checked=task.status==='done';check.id=`task-${task.id}`;check.setAttribute('aria-label',`Mark ${task.title} done`);check.addEventListener('change',()=>safely(()=>mutate(next=>next.tasks.find(t=>t.id===task.id).status=check.checked?'done':'todo','Task status updated. Evidence review flags were not changed.')));
    const text=el('div');text.append(el('p','task-title',task.title),el('p','task-meta',`${data.members.find(m=>m.id===task.ownerId).name} · ${data.criteria.find(c=>c.id===task.criterionId).title}`));
    const controls=el('div','task-controls');controls.append(el('span','duration',duration(task.minutes)),button('Edit','text-button',()=>editTask(task)));
    if(index>0)controls.append(button('↑ Priority','text-button',()=>safely(()=>mutate(next=>{[next.tasks[index-1],next.tasks[index]]=[next.tasks[index],next.tasks[index-1]];},'Task moved up. Workload was replanned.'))));
    controls.append(button('Remove','text-button',()=>safely(()=>mutate(next=>next.tasks=next.tasks.filter(t=>t.id!==task.id),'Task removed. Undo is available.'))));row.append(check,text,controls);list.append(row);
  });view.append(list);
  view.append(el('p','help',`${plan.summary.tasksDone} done · ${plan.summary.tasksTodo} pending. Estimates describe remaining effort; partial progress must be reflected by editing the estimate.`));
}
function renderCapacity(plan){
  const view=$('view');view.append(heading('Use the time you actually have.','Enter daily capacity for each teammate. Spare time from one person cannot hide another person’s overload.','+ Set a day',()=>editCapacity(),'set-capacity'));
  const grid=el('div','capacity-grid');
  data.members.forEach(member=>{const summary=plan.memberCapacity.find(m=>m.memberId===member.id),card=el('article','member-card'),top=el('div','member-heading');top.append(el('h3','',member.name),button('Edit name','text-button',()=>editMember(member)));card.append(top);
    const entries=data.capacity.filter(c=>c.memberId===member.id).sort((a,b)=>a.date.localeCompare(b.date));
    if(!entries.length)card.append(el('p','help','No available days entered. Pending work for this person will remain unscheduled.'));
    for(const entry of entries){const outside=entry.date<today||entry.date>data.project.deadline,line=el('div',`capacity-line ${outside?'outside':''}`),date=el('span','',`${niceDate(entry.date)}${outside?' · outside window':''}`),actions=el('div','line-actions');actions.append(el('span','',duration(entry.minutes)),button('Edit','text-button',()=>editCapacity(member.id,entry)),button('Remove','text-button',()=>safely(()=>mutate(next=>next.capacity=next.capacity.filter(c=>!(c.memberId===entry.memberId&&c.date===entry.date)),'Capacity entry removed. Undo is available.'))));line.append(date,actions);card.append(line);}
    card.append(button('+ Set available day','text-button',()=>editCapacity(member.id)),el('p','member-summary',`${duration(summary.scheduledMinutes)} scheduled / ${duration(summary.availableMinutes)} available in this window.`));if(summary.unscheduledMinutes)card.append(el('p','member-summary deficit',`${duration(summary.unscheduledMinutes)} of this person’s work does not fit.`));grid.append(card);
  });view.append(grid);const add=el('div','add-member-row');add.append(button('+ Add teammate','secondary',()=>editMember()));view.append(add);
}
function renderPlan(plan){
  const view=$('view'),s=plan.summary;view.append(heading('Rehearse the handoff.','A feasibility plan based on your estimates and review flags. It is not a prediction, grading decision or confirmation that files are accessible.','Export',()=>$('export-dialog').showModal(),'plan-export'));
  const gaps=[];if(s.missingRequired)gaps.push(`${s.missingRequired} required ${s.missingRequired===1?'criterion has':'criteria have'} no evidence.`);if(s.uncheckedRequired)gaps.push(`${s.uncheckedRequired} required ${s.uncheckedRequired===1?'criterion needs':'criteria need'} a team review.`);if(s.unscheduledMinutes)gaps.push(`${duration(s.unscheduledMinutes)} of pending work does not fit its owner’s available time.`);if(s.deadlinePassed)gaps.push('The planning deadline has passed.');
  const alert=el('div',`plan-alert ${gaps.length?'':'good'}`);alert.append(el('strong','',gaps.length?'Resolve these gaps before handing off.':s.tasksTodo?'Evidence is recorded; planned work remains.':'Your recorded checks are complete.'));
  if(gaps.length){const list=el('ul');for(const gap of gaps)list.append(el('li','',gap));alert.append(list);}else alert.append(document.createTextNode(s.tasksTodo?'All pending work fits the declared capacity. Complete it and review the final evidence before submission.':'Confirm your submission rules, file access and actual deadline separately. Fieldwork does not submit your project.'));view.append(alert);
  const dates=[...new Set(plan.allocations.map(a=>a.date))];
  if(!dates.length)view.append(el('p','empty',s.todoMinutes?'No pending work fits the available window. Add capacity or adjust the remaining effort.':'No pending work is scheduled. Check the evidence gaps above.'));
  dates.forEach(date=>{const day=el('article','day');day.append(el('h3','',niceDate(date)));const content=el('div','day-content');for(const allocation of plan.allocations.filter(a=>a.date===date)){const task=data.tasks.find(t=>t.id===allocation.taskId),row=el('div','allocation'),text=el('div');text.append(el('h4','',task.title),el('p','',data.members.find(m=>m.id===allocation.memberId).name));row.append(text,el('span','',duration(allocation.minutes)));content.append(row);}day.append(content);view.append(day);});
  if(plan.unscheduled.length){const block=el('div','unscheduled');block.append(el('h3','', 'Work without a place'));for(const item of plan.unscheduled){const task=data.tasks.find(t=>t.id===item.taskId);block.append(el('p','',`${task.title} · ${data.members.find(m=>m.id===task.ownerId).name} · ${duration(item.minutes)} still needs capacity`));}block.append(button('Adjust capacity →','text-button',()=>switchView('capacity')));view.append(block);}
}
function render(){
  const activeId=document.activeElement?.id,plan=planProject(data,{today}),s=plan.summary;
  $('project-title').textContent=data.project.title;$('deadline').textContent=`Last day · ${niceDate(data.project.deadline)}`;
  $('workspace-kind').textContent=`${synthetic?'Fictional sample':'Your workspace'} · ${dirty?'Unsaved changes':'In memory'}`;
  $('evidence-count').textContent=`${s.coveredRequired}/${s.requiredCriteria}`;$('task-count').textContent=`${s.tasksDone}/${data.tasks.length}`;$('deficit-count').textContent=duration(s.unscheduledMinutes);$('deficit-count').classList.toggle('deficit',s.unscheduledMinutes>0);
  $('deficit-description').textContent=s.unscheduledMinutes?'Pending work without enough owner capacity':'Unscheduled work in the planning window';
  $('undo').disabled=!history.length;
  for(const nav of document.querySelectorAll('.nav-item')){const selected=nav.dataset.view===currentView;nav.classList.toggle('active',selected);if(selected)nav.setAttribute('aria-current','page');else nav.removeAttribute('aria-current');}
  $('view').replaceChildren();({evidence:renderEvidence,tasks:renderTasks,capacity:renderCapacity,plan:renderPlan})[currentView](plan);
  if(activeId)$(activeId)?.focus({preventScroll:true});
}
function switchView(view){currentView=view;render();notify('');}
function download(content,type,name){const url=URL.createObjectURL(new Blob([content],{type})),anchor=el('a');anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportFile(kind){safely(()=>{const filename=data.project.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'fieldwork';if(kind==='json'){download(JSON.stringify(validateProject(data),null,2),'application/json',`${filename}.fieldwork.json`);dirty=false;render();}if(kind==='md')download(buildHandoffMarkdown(data,{today}),'text/markdown;charset=utf-8',`${filename}-handoff.md`);if(kind==='ics')download(buildCalendarICS(data,{today}),'text/calendar;charset=utf-8',`${filename}-workload.ics`);notify(kind==='json'?'Workspace downloaded. Keep the JSON file to restore your work.':'Export downloaded. Referenced evidence files are not included.');});}
for(const nav of document.querySelectorAll('.nav-item'))nav.addEventListener('click',()=>switchView(nav.dataset.view));
$('editor-form').addEventListener('submit',event=>{event.preventDefault();try{onSubmit?.(new FormData(event.currentTarget));$('editor-dialog').close();}catch(error){$('dialog-error').textContent=error.message;}});
$('editor-dialog').addEventListener('close',()=>{const target=opener&&$(opener);opener=null;if(target&&document.activeElement!==target)target.focus();});
for(const name of ['close-dialog','cancel-dialog'])$(name).addEventListener('click',()=>$('editor-dialog').close());
$('edit-project').addEventListener('click',editProject);
$('planning-date').addEventListener('change',()=>{try{validateDate($('planning-date').value);today=$('planning-date').value;render();notify('Planning window updated. This date controls which capacity is considered.');}catch(error){$('planning-date').value=today;notify(error.message,true);}});
$('undo').addEventListener('click',()=>{const previous=history.pop();if(!previous)return;data=previous.data;synthetic=previous.synthetic;dirty=true;render();notify('Last project change undone.');});
$('load-sample').addEventListener('click',()=>safely(()=>replace(exampleProject(today),true,'Fictional sample loaded. Names, review flags and file locations are illustrative. Undo restores the previous workspace.')));
$('new-project').addEventListener('click',()=>safely(()=>replace(blankProject(today),false,'New workspace created. Add your rubric, tasks and real capacity. Undo restores the previous workspace.')));
$('export-button').addEventListener('click',()=>$('export-dialog').showModal());$('close-export').addEventListener('click',()=>$('export-dialog').close());
$('export-json').addEventListener('click',()=>exportFile('json'));$('export-markdown').addEventListener('click',()=>exportFile('md'));$('export-calendar').addEventListener('click',()=>exportFile('ics'));
$('import-button').addEventListener('click',()=>$('import-file').click());
$('import-file').addEventListener('change',async event=>{const file=event.currentTarget.files[0];event.currentTarget.value='';if(!file)return;try{if(file.size>32*1024*1024)throw new Error('Choose a workspace JSON smaller than 32 MB.');const imported=JSON.parse(await file.text());replace(imported,false,'Workspace imported. Undo restores the previous workspace. Review the planning date before exporting.');}catch(error){notify(`Could not import: ${error.message}`,true);}});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
render();notify('Try the fictional sample: the analysis task is done, but its evidence is missing. Maya also needs 30 more minutes of capacity.');

