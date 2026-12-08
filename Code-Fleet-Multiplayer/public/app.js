const select = id => document.getElementById(id);
const names = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const periods = [1,2,'Break',3,4,'Lunch',5,6,7,8];
const dateFormatter = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const londonDate = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dateKey = date => date.toISOString().slice(0,10);
const addDays = (date,days) => new Date(date.getTime()+days*86400000);
const mondayOf = date => addDays(date,-((date.getUTCDay()+6)%7));
const storagePrefix='ij-planner-v1:'+(typeof plannerProfile==='undefined' ? '' : plannerProfile.storageKey);
let accountData={}, revision=null, saving=false, writeVersion=0;
const storedValue=(key,fallback)=>Object.hasOwn(accountData,key) ? structuredClone(accountData[key]) : fallback;
const syncFeedback=select('sync-feedback');

async function accountRequest(changes){
  const response=await fetch('/auth/planner-data',changes ? {
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({revision,changes})
  } : {});
  const result=await response.json().catch(()=>({}));
  if(!response.ok){
    throw new Error(result.error || (response.status===401 ? 'Sign in again to access your planner.' : 'Could not reach your planner account. Try again.'));
  }
  if(!result.data || !Object.hasOwn(result,'revision')) throw new Error('The planner account response was incomplete.');
  return result;
}

async function saveAccount(changes){
  if(saving) throw new Error('A save is already in progress.');
  saving=true;
  writeVersion++;
  syncFeedback.textContent='Saving…';
  try {
    const result=await accountRequest(changes);
    accountData=result.data;
    revision=result.revision;
    syncFeedback.textContent='Saved to your account.';
  } catch(error){
    syncFeedback.textContent='Could not save to your account.';
    throw error;
  } finally {
    saving=false;
    writeVersion++;
  }
}

async function saveValue(key,value){
  await saveAccount({[key]:value});
}

const editor = select('editor');
const form = select('plan-form');
let monday, dayIndex, activePlan;
let view = 'day';

function goToday(){
  const today = new Date(londonDate()+'T00:00:00Z');
  monday = mondayOf(today);
  dayIndex = (today.getUTCDay()+6)%7;
}
function make(tag,className,text){
  const element = document.createElement(tag);
  element.className = className;
  if(text) element.textContent = text;
  return element;
}
const weekAMonday = Date.UTC(2026,10,16);
function automaticCycle(weekStart){
  const elapsedWeeks=(weekStart-weekAMonday)/(7*86400000);
  return elapsedWeeks%2===0 ? 'A' : 'B';
}
function manualCycle(weekStart=monday){
  const selected=accountData.cycles?.[dateKey(weekStart)];
  return selected==='A' || selected==='B' ? selected : null;
}
function cycle(weekStart=monday){return manualCycle(weekStart) || automaticCycle(weekStart);}

const importedTimetable=()=>accountData['imported-timetable'];
const importedDay=date=>importedTimetable()?.[dateKey(date)];
const wholeDate=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'});
const calendarDate=value=>wholeDate.format(new Date(value+'T00:00:00Z'));

function timetableClasses(){
  if(!importedTimetable()) return classes;
  const entries={};
  for(const day of Object.values(importedTimetable())){
    for(const {id,subject,group,room} of Object.values(day.lessons)){
      entries[id]=[subject,group,room,classes[id]?.[3] || 'computing'];
    }
  }
  return entries;
}

function lessonAt(date,period){
  if(importedTimetable()){
    const lesson=importedDay(date)?.lessons[period];
    return lesson ? {...lesson,colour:classes[lesson.id]?.[3] || 'computing'} : null;
  }
  const weekday=(date.getUTCDay()+6)%7;
  const slot=timetable[cycle(mondayOf(date))][weekday]?.[period];
  if(!slot) return null;
  const [id,roomOverride]=slot.split(':');
  const [subject,group,defaultRoom,colour]=classes[id];
  return {id,subject,group,room:roomOverride || defaultRoom,colour};
}

function previousLessonNotes(key){
  const [day,period,classId]=key.split('/');
  const lessonDate=new Date(day+'T00:00:00Z');
  const dates=importedTimetable()
    ? Object.keys(importedTimetable()).filter(date=>date<=day).sort().reverse()
    : Array.from({length:7*(Object.keys(accountData.cycles || {}).length+2)+1},(_,offset)=>dateKey(addDays(lessonDate,-offset)));
  for(const candidate of dates){
    const date=new Date(candidate+'T00:00:00Z');
    const lastPeriod=candidate===day ? Number(period)-1 : 8;
    for(let earlierPeriod=lastPeriod;earlierPeriod>=1;earlierPeriod--){
      if(lessonAt(date,earlierPeriod)?.id!==classId) continue;
      const notes=accountData[[dateKey(date),earlierPeriod,classId].join('/')]?.notes;
      return notes?.trim() ? {notes,date,period:earlierPeriod} : null;
    }
  }
  return null;
}
let deadlinesByClass=new Map();
const classroomDueTime=new Intl.DateTimeFormat('en-GB',{
  day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hourCycle:'h23',timeZone:'Europe/London'
});
const classroomDueDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London'});

function updateLessonDeadline(badge){
  const {classId,lessonDate}=badge.dataset;
  const next=deadlinesByClass.get(classId)?.find(item=>item.localDate>=lessonDate);
  badge.hidden=!next;
  badge.textContent=next ? 'Due '+next.label+' · '+next.title : '';
}

function setClassroomDeadlines(links,deadlines){
  const courses=new Map();
  for(const item of deadlines){
    if(!courses.has(item.courseId)) courses.set(item.courseId,[]);
    const instant=item.due ? new Date(item.due) : null;
    courses.get(item.courseId).push({
      ...item,
      localDate:instant ? classroomDueDay.format(instant) : item.date,
      label:instant ? classroomDueTime.format(instant) : dateFormatter.format(new Date(item.date+'T00:00:00Z'))
    });
  }
  deadlinesByClass=new Map(links.map(([classId,courseId])=>[classId,courses.get(courseId) || []]));
  select('schedule').querySelectorAll('.lesson-deadline').forEach(updateLessonDeadline);
}

function lessonCell(day,period){
  const cell = make('div','cell');
  const date=addDays(monday,day);
  if(!importedTimetable()){
    const events=[...(staffEvents[day]?.[period] || []),...(weekStaffEvents[cycle()]?.[day]?.[period] || [])];
    events.forEach(name=>cell.append(make('div','event',name)));
    if(plannerProfile.admin && cycle()==='B' && day===1 && period===1) cell.append(make('div','event','IT meeting · C1-APJ'));
  }
  const lesson=lessonAt(date,period);
  if(lesson){
    const {id:classId,subject,group,room,colour,start,end}=lesson;
    const lessonDate=dateKey(date);
    const key=[lessonDate,period,classId].join('/');
    const plan=storedValue(key,{});
    const btn=make('button','lesson '+colour);
    btn.append(make('strong','',subject),make('span','',[group,room].filter(Boolean).join(' · ')));
    if(start) btn.append(make('span','',start+'–'+end));
    if(Object.values(plan).some(Boolean)) btn.append(make('span','status',plan.title || 'Plan saved'));
    if(previousLessonNotes(key)) btn.append(make('span','previous-notes-badge','Previous lesson notes'));
    const deadline=make('span','lesson-deadline');
    deadline.dataset.classId=classId;
    deadline.dataset.lessonDate=lessonDate;
    updateLessonDeadline(deadline);
    btn.append(deadline);
    btn.onclick = () => openPlan(key,subject,group,room,day,period);
    cell.append(btn);
  }
  if(!cell.children.length) cell.append(make('div','empty',typeof period==='number' ? 'No entry' : ''));
  return cell;
}
function render(){
  renderTodos();
  const imported=importedTimetable();
  select('cycle-settings').hidden=Boolean(imported);
  select('sample-timetable').hidden=Boolean(imported) || !plannerProfile.sampleTimetable;
  const notice=select('timetable-range-notice');
  notice.hidden=true;
  if(imported){
    const dates=Object.keys(imported).sort();
    const firstDate=dateKey(view==='week' ? monday : addDays(monday,dayIndex));
    const lastDate=dateKey(addDays(monday,view==='week' ? 6 : dayIndex));
    if(lastDate<dates[0] || firstDate>dates.at(-1)){
      notice.textContent='No imported timetable for these dates. Import another iSAMS export in Settings.';
      notice.hidden=false;
    }
  }
  select('date-label').textContent = view==='week'
    ? dateFormatter.format(monday)+' – '+dateFormatter.format(addDays(monday,6))+' '+addDays(monday,6).getUTCFullYear()
    : names[dayIndex]+' '+dateFormatter.format(addDays(monday,dayIndex))+' '+addDays(monday,dayIndex).getUTCFullYear();
  for(const id of ['day','week']) select(id).setAttribute('aria-pressed',String(id===view));
  const cyclePicker=select('timetable-cycle');
  cyclePicker.options[0].textContent='Auto (Week '+automaticCycle(monday)+')';
  cyclePicker.value=manualCycle() || 'auto';
  const days = select('days');
  days.hidden = view==='week';
  days.style.display = days.hidden ? 'none' : '';
  days.replaceChildren();
  names.forEach((name,index)=>{
    const btn=make('button','','');
    btn.setAttribute('aria-label',name+' '+dateFormatter.format(addDays(monday,index)));
    btn.setAttribute('aria-pressed',String(index===dayIndex));
    btn.append(make('span','',name.slice(0,3)),make('small','',String(addDays(monday,index).getUTCDate())));
    btn.onclick=()=>{dayIndex=index;render();btnFocus(index);};
    days.append(btn);
  });
  const schedule = select('schedule');
  schedule.replaceChildren();
  const visiblePeriods=imported ? periods.filter(period=>typeof period==='number')
    : names.some((_,day)=>staffEvents[day]?.Reg?.length) ? ['Reg',...periods] : periods;
  if(view==='day'){
    const events=eventList(dayIndex);
    if(events.children.length){
      const section=make('section','planner-events');
      section.append(make('h2','','Events'),events);
      schedule.append(section);
    }
    if(dayIndex>=5){
      schedule.append(make('p','empty','No teaching periods'));
      return;
    }
    for(const period of visiblePeriods){
      const row=make('div','daily');
      row.append(make('span','period',typeof period==='number'?'P'+period:period),lessonCell(dayIndex,period));
      schedule.append(row);
    }
    return;
  }
  const tableWrap=make('div','table-wrap');
  const table=make('table','');
  const head=table.createTHead().insertRow();
  ['Period',...names].forEach(name=>head.append(make('th','',name)));
  const body=table.createTBody();
  const eventRow=body.insertRow();
  const eventHeading=make('th','period','Events');
  eventHeading.scope='row';
  eventRow.append(eventHeading);
  names.forEach((_,index)=>eventRow.insertCell().append(eventList(index)));
  for(const period of visiblePeriods){
    const row=body.insertRow();
    const heading=make('th','period',typeof period==='number'?'P'+period:period);
    heading.scope='row';
    row.append(heading);
    names.forEach((_,index)=>{
      const cell=row.insertCell();
      if(index<5) cell.append(lessonCell(index,period));
    });
  }
  tableWrap.append(table);
  schedule.append(tableWrap);
}
function btnFocus(index){select('days').children[index].focus();}
function resourceURLs(value){
  return value.split('\n').map(line=>line.trim()).filter(Boolean).map(line=>{
    const url=new URL(line);
    if(!['http:','https:'].includes(url.protocol)) throw new Error('Unsupported link');
    return url;
  });
}
let draftResourceNames=new Map();

function renderPlanResources(){
  const links=select('links');
  links.replaceChildren();
  let urls;
  try {urls=resourceURLs(form.elements.resources.value);}
  catch {return;}
  for(const url of urls){
    const link=make('a','',draftResourceNames.get(url.href) || url.href);
    link.href=url.href;
    link.target='_blank';
    link.rel='noopener noreferrer';
    links.append(link);
  }
}
form.elements.resources.addEventListener('input',renderPlanResources);

function addDriveResources(documents){
  const resources=form.elements.resources;
  const lines=resources.value.split('\n');
  const known=new Set(lines.map(line=>{
    try {return new URL(line.trim()).href;}
    catch {return line.trim();}
  }));
  let added=0;
  for(const item of documents){
    if(typeof item.url!=='string' || !URL.canParse(item.url)) continue;
    const url=new URL(item.url);
    if(url.protocol!=='https:' || !['docs.google.com','drive.google.com'].includes(url.hostname)) continue;
    if(typeof item.name==='string' && item.name.trim()) draftResourceNames.set(url.href,item.name.trim().slice(0,300));
    if(known.has(url.href)) continue;
    known.add(url.href);
    lines.push(url.href);
    added++;
  }
  resources.value=lines.join('\n').trim();
  renderPlanResources();
  return added;
}

function openPlan(key,subject,group,room,day,period){
  activePlan=key;
  select('lesson-heading').textContent=subject+' · '+group;
  select('lesson-meta').textContent=names[day]+' '+dateFormatter.format(addDays(monday,day))+' · P'+period+' · '+room;
  const previous=previousLessonNotes(key);
  select('previous-notes').hidden=!previous;
  select('previous-notes-source').textContent=previous ? dateFormatter.format(previous.date)+' · P'+previous.period : '';
  select('previous-notes-text').textContent=previous?.notes || '';
  const saved=storedValue(key,{});
  for(const field of ['title','notes','homework','resources']) form.elements[field].value=saved[field] || '';
  select('feedback').textContent='';
  draftResourceNames=new Map(Object.entries(saved.resourceNames || {}));
  renderPlanResources();
  editor.showModal();
  editor.dispatchEvent(new Event('planner-lesson-open'));
}
form.onsubmit=async event=>{
  event.preventDefault();
  const plan=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
  let urls;
  try {urls=resourceURLs(plan.resources);}
  catch {select('feedback').textContent='Use one complete http:// or https:// link per line.';return;}
  const resourceNames=Object.fromEntries(urls.filter(url=>draftResourceNames.has(url.href))
    .map(url=>[url.href,draftResourceNames.get(url.href)]));
  if(Object.keys(resourceNames).length) plan.resourceNames=resourceNames;
  try {await saveValue(activePlan,plan);}
  catch(error) {select('feedback').textContent=error.message;return;}
  editor.close();
  render();
};
select('close').onclick=select('cancel').onclick=()=>{if(!saving) editor.close();};
select('day').onclick=()=>{view='day';render();};
select('week').onclick=()=>{view='week';render();};
select('today').onclick=()=>{goToday();view='day';render();};
select('previous').onclick=()=>{monday=addDays(monday,-7);render();};
select('next').onclick=()=>{monday=addDays(monday,7);render();};
select('timetable-cycle').onchange=async event=>{
  const choice=event.target.value;
  const key=dateKey(monday);
  const cycleSettings=storedValue('cycles',{});
  if(choice==='auto') delete cycleSettings[key];
  else cycleSettings[key]=choice;
  const feedback=select('cycle-feedback');
  feedback.textContent='';
  try {await saveValue('cycles',cycleSettings);} catch(error){feedback.textContent=error.message;}
  render();
};
const eventEditor=select('event-editor');
const eventForm=select('event-form');
const eventFields=['title','date','time','location','notes'];
let editingEvent;
let draftEventId;
const calendarLinks=()=>accountData['calendar-events'] || {};
const calendarDialog=select('calendar-dialog');
let calendarConnected=false;
let calendarStatusRequest=0;

async function checkCalendar(){
  const request=++calendarStatusRequest;
  const eventStatus=select('event-calendar-status');
  const status=select('calendar-status');
  const connect=select('event-calendar-connect');
  try {
    const response=await fetch('/auth/calendar-status');
    if(!response.ok) throw new Error('Calendar connection could not be checked. Try again.');
    const {connected}=await response.json();
    if(request!==calendarStatusRequest) return;
    calendarConnected=connected;
    status.textContent=connected ? 'Connected to your school Google Calendar.' : 'Connect your school Google Calendar to add events and reminders.';
    eventStatus.textContent=connected ? 'The event details and notes will be copied to Google Calendar.' : 'Connect Calendar, then return to this tab to save your event.';
    connect.hidden=connected;
    select('calendar-connect').textContent=connected ? 'Reconnect Google Calendar' : 'Connect Google Calendar';
  } catch(error){
    if(request!==calendarStatusRequest) return;
    status.textContent=eventStatus.textContent=error.message;
    connect.hidden=false;
  }
}

function updateEventCalendar(){
  const fields=eventForm.elements;
  const enabled=fields.sendToCalendar.checked;
  select('event-calendar-options').hidden=!enabled;
  fields.endTime.disabled=!enabled || !fields.time.value;
  fields.reminder.disabled=fields.endTime.disabled;
}

async function writeEvent(change){
  if(saving) return false;
  saving=true;
  writeVersion++;
  try {
    const response=await fetch('/auth/calendar-event',{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...change,revision})
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(result.error || 'Could not save the event. Reload to check your planner before retrying.');
    accountData=result.data;
    revision=result.revision;
    syncFeedback.textContent=result.warning || 'Saved to your account.';
    return result;
  } finally {
    saving=false;
    writeVersion++;
  }
}

function showPendingCalendarUpdates(){
  const list=select('calendar-pending');
  list.replaceChildren();
  for(const [id,link] of Object.entries(calendarLinks())){
    if(!link.pending) continue;
    const item=accountData.events?.[id];
    const title=item?.title || 'Removed event';
    const row=make('li','user-row');
    const button=make('button','','Retry');
    button.setAttribute('aria-label','Retry Google Calendar update for '+title);
    button.onclick=async()=>{
      if(saving) return;
      button.disabled=true;
      try {
        const result=await writeEvent({action:'retry',id});
        select('calendar-status').textContent=result.warning || 'Google Calendar updated.';
        render();
        showPendingCalendarUpdates();
      } catch(error){select('calendar-status').textContent=error.message;}
      finally {button.disabled=false;}
    };
    row.append(make('span','',title+' · '+(link.pending==='delete' ? 'Removal pending' : 'Update pending')),button);
    list.append(row);
  }
}

select('open-calendar').onclick=()=>{
  calendarDialog.showModal();
  showPendingCalendarUpdates();
  checkCalendar();
};
select('close-calendar').onclick=()=>{if(!saving) calendarDialog.close();};
window.addEventListener('focus',()=>{
  if(eventEditor.open && eventForm.elements.sendToCalendar.checked) checkCalendar();
});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible' && eventEditor.open && eventForm.elements.sendToCalendar.checked) checkCalendar();
});

function eventList(day){
  const container=make('div','event-list');
  const lessonDate=addDays(monday,day);
  const date=dateKey(lessonDate);
  for(const item of [...(importedDay(lessonDate)?.events || [])].sort((a,b)=>a.start.localeCompare(b.start))){
    const card=make('div','custom-event');
    card.append(make('strong','',item.title),make('span','',[item.start+'–'+item.end,item.room].filter(Boolean).join(' · ')));
    container.append(card);
  }
  const entries=Object.entries(storedValue('events',{}))
    .filter(([,item])=>item.date===date)
    .sort(([,a],[,b])=>a.time.localeCompare(b.time) || a.title.localeCompare(b.title));
  for(const [id,item] of entries){
    const card=make('button','custom-event');
    card.append(make('strong','',item.title));
    card.append(make('span','',[item.time || 'All day',item.location].filter(Boolean).join(' · ')));
    const link=Object.hasOwn(calendarLinks(),id) ? calendarLinks()[id] : null;
    if(link) card.append(make('span','calendar-event-state',link.pending ? 'Calendar update pending' : 'On Google Calendar'));
    card.onclick=()=>openEvent(id,item);
    container.append(card);
  }
  return container;
}

function openEvent(id,item={}){
  editingEvent=id;
  draftEventId=id || crypto.randomUUID();
  const fields=eventForm.elements;
  const link=id && Object.hasOwn(calendarLinks(),id) ? calendarLinks()[id] : null;
  select('event-heading').textContent=id?'Edit event':'Add event';
  select('delete-event').hidden=!id;
  select('event-feedback').textContent=link?.pending ? 'A Google Calendar update is pending. You can retry it in Settings → Google Calendar.' : '';
  for(const field of eventFields) fields[field].value=item[field] || '';
  fields.date.value=item.date || dateKey(addDays(monday,dayIndex));
  fields.endTime.value=item.endTime || '';
  fields.sendToCalendar.checked=Boolean(link && link.pending!=='delete');
  fields.reminder.value=String(link?.reminder ?? '');
  select('event-calendar-status').textContent='';
  select('event-calendar-connect').hidden=calendarConnected;
  updateEventCalendar();
  eventEditor.showModal();
  if(fields.sendToCalendar.checked) checkCalendar();
}

async function commitEvent(change){
  const feedback=select('event-feedback');
  feedback.textContent='Saving…';
  try {
    const result=await writeEvent(change);
    if(!result) return false;
    if(result.warning){
      feedback.textContent='Saved in the planner. '+result.warning;
      if(change.action==='save'){
        editingEvent=change.id;
        select('event-heading').textContent='Edit event';
        select('delete-event').hidden=false;
      }
      render();
      return false;
    }
    eventEditor.close();
    return true;
  } catch(error){
    feedback.textContent=error.message;
    return false;
  }
}

eventForm.elements.sendToCalendar.onchange=()=>{
  updateEventCalendar();
  if(eventForm.elements.sendToCalendar.checked) checkCalendar();
};
eventForm.elements.time.onchange=updateEventCalendar;
eventForm.onsubmit=async event=>{
  event.preventDefault();
  if(saving) return;
  const fields=eventForm.elements;
  const item=Object.fromEntries(eventFields.map(field=>[field,fields[field].value.trim()]));
  const date=new Date(item.date+'T00:00:00Z');
  const link=fields.sendToCalendar.checked;
  if(!item.title || !Number.isFinite(+date)){
    select('event-feedback').textContent='Enter a title and a valid date.';
    return;
  }
  if(link && !calendarConnected){
    select('event-feedback').textContent='Connect your school Google Calendar first, or untick the box to save this event in the planner.';
    return;
  }
  if(link && item.time && fields.endTime.value) item.endTime=fields.endTime.value;
  if(item.endTime && item.endTime<=item.time){
    select('event-feedback').textContent='Choose an end time after the start time.';
    return;
  }
  const reminder=link && item.time && fields.reminder.value ? Number(fields.reminder.value) : null;
  if(!await commitEvent({action:'save',id:draftEventId,event:item,link,reminder})) return;
  monday=mondayOf(date);
  dayIndex=(date.getUTCDay()+6)%7;
  render();
  select('add-event').focus();
};

select('add-event').onclick=()=>openEvent();
select('cancel-event').onclick=()=>{if(!saving) eventEditor.close();};
select('delete-event').onclick=async()=>{
  if(saving || !editingEvent) return;
  const linked=Object.hasOwn(calendarLinks(),editingEvent);
  if(!confirm(linked ? 'Delete this event from the planner and Google Calendar?' : 'Delete this event?')) return;
  if(await commitEvent({action:'delete',id:editingEvent})){
    render();
    select('add-event').focus();
  }
};

const colourScheme=select('colour-scheme');

function applyColourScheme(value){
  const theme=Array.from(colourScheme.options).some(option=>option.value===value) ? value : 'classic';
  document.documentElement.dataset.theme=theme;
  colourScheme.value=theme;
  const headerColour=getComputedStyle(document.documentElement).getPropertyValue('--header').trim();
  document.querySelector('meta[name="theme-color"]').content=headerColour;
}

colourScheme.onchange=async()=>{
  const feedback=select('theme-feedback');
  feedback.textContent='';
  const value=colourScheme.value;
  try {await saveValue('colour-scheme',value);}
  catch(error){feedback.textContent=error.message;}
  applyColourScheme(storedValue('colour-scheme','classic'));
};

const settingsDialog=select('settings-dialog');
select('open-settings').onclick=()=>settingsDialog.showModal();
select('close-settings').onclick=()=>settingsDialog.close();

const timetableDialog=select('timetable-import');
const timetableForm=select('timetable-import-form');
const timetableFile=select('timetable-file');
const timetableFeedback=select('timetable-import-feedback');
const timetablePreview=select('timetable-preview');
const saveTimetableButton=select('save-timetable');
const removeTimetableButton=select('remove-timetable');
let pendingTimetable;
let fileRead=0;

function resetTimetablePreview(){
  pendingTimetable=null;
  timetableFeedback.textContent='';
  timetablePreview.hidden=true;
  timetablePreview.replaceChildren();
  saveTimetableButton.disabled=true;
}

select('open-timetable-import').onclick=()=>{
  timetableForm.reset();
  resetTimetablePreview();
  const dates=Object.keys(importedTimetable() || {}).sort();
  select('timetable-coverage').textContent=dates.length
    ? 'Your import covers '+calendarDate(dates[0])+' to '+calendarDate(dates.at(-1))+'.'
    : '';
  removeTimetableButton.hidden=!dates.length;
  timetableDialog.showModal();
};
select('close-timetable-import').onclick=()=>{if(!saving) timetableDialog.close();};
timetableDialog.addEventListener('close',()=>{fileRead++;});

timetableFile.onchange=async()=>{
  const request=++fileRead;
  resetTimetablePreview();
  const file=timetableFile.files[0];
  if(!file) return;
  try {
    if(file.size>2000000) throw new Error('The timetable file is too large. Export a shorter date range.');
    const text=await file.text();
    if(request!==fileRead || !timetableDialog.open) return;
    const result=parseTimetableCalendar(text,classes);
    timetableFeedback.textContent=result.lessonCount+' lessons and '+result.eventCount+' other entries · '
      +calendarDate(result.start)+' to '+calendarDate(result.end);
    const dates=Object.keys(result.days).sort();
    const sampleDate=dates.find(date=>date>=londonDate() && Object.keys(result.days[date].lessons).length)
      || dates.find(date=>Object.keys(result.days[date].lessons).length);
    for(const item of Object.values(result.days[sampleDate].lessons)){
      timetablePreview.append(make('li','',calendarDate(sampleDate)+' · '+item.start+' · '+item.subject+' · '+item.group));
    }
    timetablePreview.hidden=false;
    pendingTimetable=result;
    saveTimetableButton.disabled=false;
  } catch(error){
    if(request===fileRead) timetableFeedback.textContent=error.message;
  }
};

async function saveImportedTimetable(value){
  if(saving) return;
  saveTimetableButton.disabled=true;
  removeTimetableButton.disabled=true;
  timetableFile.disabled=true;
  try {
    await saveValue('imported-timetable',value);
    timetableDialog.close();
    settingsDialog.close();
    select('open-settings').focus();
    render();
    window.dispatchEvent(new Event('planner-data-updated'));
  } catch(error){
    timetableFeedback.textContent=error.message;
  } finally {
    timetableFile.disabled=false;
    removeTimetableButton.disabled=false;
    saveTimetableButton.disabled=!pendingTimetable;
  }
}

timetableForm.onsubmit=event=>{
  event.preventDefault();
  if(!pendingTimetable) return;
  const {days,start,end}=pendingTimetable;
  const remaining=Object.entries(importedTimetable() || {}).filter(([date])=>date<start || date>end);
  saveImportedTimetable({...Object.fromEntries(remaining),...days});
};
removeTimetableButton.onclick=()=>{
  if(confirm('Use the original timetable? Your lesson notes and plans will stay saved.')){
    saveImportedTimetable(null);
  }
};

const usersDialog=select('users-dialog');
const usersForm=select('users-form');
const userList=select('users-list');
const usersFeedback=select('users-feedback');

async function updateUsers(change){
  usersFeedback.textContent='Loading…';
  select('users-dialog').setAttribute('aria-busy','true');
  try {
    const options=change ? {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(change)} : {};
    const response=await fetch('/auth/users',options);
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.error || 'Could not update the user list. Try signing in again.');
    userList.replaceChildren();
    for(const email of data.users){
      const row=make('li','user-row');
      const remove=make('button','','Remove');
      remove.setAttribute('aria-label','Remove '+email);
      remove.onclick=()=>{
        if(confirm('Remove planner access for '+email+'?')) updateUsers({action:'remove',email});
      };
      row.append(make('span','',email),remove);
      userList.append(row);
    }
    usersFeedback.textContent=data.users.length ? '' : 'No testers added yet.';
    if(change?.action==='add') usersForm.reset();
  } catch(error){
    usersFeedback.textContent=error.message;
  } finally {
    select('users-dialog').removeAttribute('aria-busy');
  }
}

select('manage-users').onclick=()=>{usersDialog.showModal();updateUsers();};
select('close-users').onclick=()=>usersDialog.close();
usersForm.onsubmit=event=>{
  event.preventDefault();
  updateUsers({action:'add',email:usersForm.elements.email.value});
};

function browserData(){
  const data={};
  try {
    for(let index=0;index<localStorage.length;index++){
      const key=localStorage.key(index);
      if(!key?.startsWith(storagePrefix)) continue;
      const name=key.slice(storagePrefix.length);
      if(!['colour-scheme','classroom-links','cycles','events'].includes(name) && !/^\d{4}-\d{2}-\d{2}\/[1-8]\/[a-z0-9]+$/i.test(name)) continue;
      try {data[name]=JSON.parse(localStorage.getItem(key));} catch {}
    }
  } catch {}
  return data;
}

function sameValue(first,second){
  return JSON.stringify(first)===JSON.stringify(second);
}

function browserImport(local,online){
  const changes={}, conflicts=[];
  for(const [key,value] of Object.entries(local)){
    if(['events','cycles','classroom-links'].includes(key)){
      const existing=online[key] || {};
      const merged={...existing};
      for(const [id,item] of Object.entries(value || {})){
        if(!Object.hasOwn(existing,id)) merged[id]=item;
        else if(!sameValue(item,existing[id])){
          const label=key==='events' ? 'Event: '+item.title : key==='cycles' ? 'Timetable week: '+id : 'Classroom link: '+(timetableClasses()[id]?.[1] || id);
          conflicts.push(label);
        }
      }
      if(!sameValue(merged,existing)) changes[key]=merged;
    } else if(!Object.hasOwn(online,key)){
      changes[key]=value;
    } else if(!sameValue(online[key],value)){
      const [date,period,classId]=key.split('/');
      conflicts.push(key==='colour-scheme' ? 'Colour scheme' : date+' · P'+period+' · '+(timetableClasses()[classId]?.[1] || classId));
    }
  }
  return {changes,conflicts};
}

const importButton=select('import-browser');
const importMarker=storagePrefix+'account-import-reviewed';
function offerImport(){
  try {importButton.hidden=!!localStorage.getItem(importMarker) || !Object.keys(browserData()).length;}
  catch {importButton.hidden=true;}
}

importButton.onclick=async()=>{
  const {changes,conflicts}=browserImport(browserData(),accountData);
  const feedback=select('import-feedback');
  const summary=conflicts.length
    ? 'These entries differ and will keep the account version:\n'+conflicts.slice(0,10).join('\n')+(conflicts.length>10?'\n…and '+(conflicts.length-10)+' more.':'')+'\n\n'
    : '';
  if(!confirm(summary+'Import entries that are missing from your account? Your original browser data will be kept.')) return;
  try {
    if(Object.keys(changes).length) await saveAccount(changes);
    try {localStorage.setItem(importMarker,'1');} catch {}
    offerImport();
    applyColourScheme(storedValue('colour-scheme','classic'));
    render();
    window.dispatchEvent(new Event('planner-data-updated'));
    feedback.textContent=conflicts.length ? 'Import finished. Existing account entries were kept.' : 'Browser data reviewed and synced.';
  } catch(error){feedback.textContent=error.message;}
};

const todoForm=select('todo-form');
const todoInput=select('todo-input');
const todoList=select('todo-list');
const todoFeedback=select('todo-feedback');

function renderTodos(){
  const tasks=storedValue('todos',[]);
  select('todo-count').textContent=tasks.filter(task=>!task.done).length+' open';
  todoList.replaceChildren();
  for(const task of tasks){
    const row=make('li','todo-row');
    const label=make('label',task.done ? 'todo-done' : '');
    const checkbox=make('input','');
    checkbox.type='checkbox';
    checkbox.checked=task.done;
    checkbox.dataset.taskId=task.id;
    checkbox.onchange=()=>{
      const done=checkbox.checked;
      checkbox.checked=task.done;
      changeTodos(items=>items.map(item=>item.id===task.id ? {...item,done} : item),task.id);
    };
    label.append(checkbox,make('span','',task.text));
    const remove=make('button','todo-remove','×');
    remove.type='button';
    remove.setAttribute('aria-label','Remove '+task.text);
    remove.onclick=()=>changeTodos(items=>items.filter(item=>item.id!==task.id));
    row.append(label,remove);
    todoList.append(row);
  }
}

async function changeTodos(update,focusTask){
  if(saving) return false;
  todoFeedback.textContent='Saving…';
  try {
    await saveValue('todos',update(storedValue('todos',[])));
    renderTodos();
    const nextFocus=[...todoList.querySelectorAll('input')].find(input=>input.dataset.taskId===focusTask) || todoInput;
    nextFocus.focus();
    todoFeedback.textContent='Tasks saved.';
    return true;
  } catch(error){
    todoFeedback.textContent=error.message;
    return false;
  }
}

todoForm.onsubmit=async event=>{
  event.preventDefault();
  const text=todoInput.value.trim();
  if(!text) return;
  if(storedValue('todos',[]).length>=300){
    todoFeedback.textContent='Remove a task before adding another.';
    return;
  }
  if(await changeTodos(items=>[...items,{id:crypto.randomUUID(),text,done:false}]) && todoInput.value.trim()===text) todoInput.value='';
};

for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('cancel',event=>{if(saving) event.preventDefault();});
}

const plannerReady=(async()=>{
  if(typeof timetable === 'undefined' || typeof plannerProfile === 'undefined'){
    const result=new URLSearchParams(location.search).get('login');
    if(result==='denied') select('sign-in-message').textContent='This Google account is not authorised for the pilot.';
    if(result==='failed') select('sign-in-message').textContent='Google sign-in could not finish. Please try again.';
    return false;
  }
  const loading=select('account-loading');
  loading.hidden=false;
  loading.textContent='Loading your planner account…';
  select('sign-in-message').hidden=true;
  select('sign-in').querySelector('a').hidden=true;
  try {
    const result=await accountRequest();
    accountData=result.data;
    revision=result.revision;
  } catch(error){
    loading.textContent=error.message+' Reload this page to retry.';
    const signIn=select('sign-in').querySelector('a');
    signIn.hidden=false;
    return false;
  }
  select('open-settings').hidden=false;
  select('manage-users').hidden=!plannerProfile.admin;
  offerImport();
  applyColourScheme(storedValue('colour-scheme','classic'));
  select('sign-in').hidden=true;
  select('planner').hidden=false;
  goToday();
  render();
  const calendarOutcome=new URLSearchParams(location.search).get('calendar');
  if(calendarOutcome){
    const url=new URL(location.href);
    url.searchParams.delete('calendar');
    history.replaceState(null,'',url);
    calendarDialog.showModal();
    showPendingCalendarUpdates();
    if(calendarOutcome==='connected') checkCalendar();
    else select('calendar-status').textContent={
      account:'Choose the same school Google account you use for the planner.',
      expired:'Your connection request expired. Start again.',
      denied:'Google Calendar access was not granted. Try connecting again.',
      policy:'Your school’s Google Workspace policy blocked access.'
    }[calendarOutcome] || 'Google Calendar could not be connected. Try again.';
  }
  return true;
})();

async function refreshAccount(){
  if(!await plannerReady || saving || editor.dataset.picking || document.querySelector('dialog[open]')) return;
  const version=writeVersion;
  const current=revision;
  try {
    const result=await accountRequest();
    if(version!==writeVersion || current!==revision || editor.dataset.picking || document.querySelector('dialog[open]') || result.revision===revision) return;
    const timetableChanged=!sameValue(importedTimetable(),result.data['imported-timetable']);
    const linksChanged=!sameValue(accountData['classroom-links'],result.data['classroom-links']);
    accountData=result.data;
    revision=result.revision;
    applyColourScheme(storedValue('colour-scheme','classic'));
    render();
    if(linksChanged || timetableChanged) window.dispatchEvent(new Event('planner-data-updated'));
  } catch(error){syncFeedback.textContent=error.message;}
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible') refreshAccount();});
window.addEventListener('focus',refreshAccount);

if('serviceWorker' in navigator && window.isSecureContext){
  navigator.serviceWorker.getRegistration('/').then(registration=>{
    if(registration?.active?.scriptURL===new URL('/sw.js',location.origin).href) return registration.update();
  }).catch(()=>{});
}
window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});
