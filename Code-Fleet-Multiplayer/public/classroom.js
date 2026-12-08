plannerReady.then(ready=>{
  if(!ready) return;
  const classroomDialog=select('classroom-dialog');
  const classroomStatus=select('classroom-status');
  const classroomForm=select('classroom-links');
  const fields=select('classroom-link-fields');
  const deadlinePanel=select('classroom-deadlines');
  const deadlineStatus=select('classroom-deadline-status');
  const deadlineList=select('classroom-deadline-list');
  const count=select('classroom-count');
  const connect=select('classroom-connect');
  const disconnect=select('classroom-disconnect');
  const savedLinks=()=>storedValue('classroom-links',{});
  const linkFields=()=>Array.from(fields.querySelectorAll('select'));
  let deadlineRequest=0;

  async function classroomRequest(action,body,method=body ? 'POST' : 'GET'){
    const response=await fetch('/auth/classroom-'+action,{
      method,headers:body ? {'content-type':'application/json'} : {},
      body:body ? JSON.stringify(body) : undefined
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(result.error || 'Classroom is unavailable. Try signing in again.');
    return result;
  }

  async function loadClassroom(){
    classroomStatus.textContent='Checking connection…';
    fields.replaceChildren();
    classroomForm.hidden=true;
    connect.hidden=true;
    disconnect.hidden=true;
    try {
      const {connected}=await classroomRequest('status');
      if(!connected){
        classroomStatus.textContent='Connect your school Google account to show published deadlines.';
        connect.hidden=false;
        return;
      }
      disconnect.hidden=false;
      const {courses}=await classroomRequest('courses');
      const available=courses.sort((a,b)=>a.name.localeCompare(b.name) || (a.section || '').localeCompare(b.section || ''));
      const saved=savedLinks();
      classroomStatus.textContent=available.length ? 'Choose a Classroom course for each timetable class.' : 'No active Classroom courses found for this account.';
      if(!available.length) return;
      for(const [id,[subject,group]] of Object.entries(timetableClasses())){
        const label=make('label','',subject+' · '+group);
        const picker=make('select','settings-select');
        picker.dataset.classId=id;
        picker.append(new Option('No linked course',''));
        for(const course of available){
          picker.append(new Option([course.name,course.section].filter(Boolean).join(' · '),course.id));
        }
        picker.value=available.some(course=>course.id===saved[id]) ? saved[id] : '';
        label.append(picker);
        fields.append(label);
      }
      classroomForm.hidden=false;
    } catch(error){
      classroomStatus.textContent=error.message;
      connect.textContent='Reconnect Google Classroom';
      connect.hidden=false;
    }
  }

  async function loadDeadlines(){
    const request=++deadlineRequest;
    const activeClasses=timetableClasses();
    const links=Object.entries(savedLinks()).filter(([id])=>Object.hasOwn(activeClasses,id));
    const ids=[...new Set(links.map(([,courseId])=>courseId))];
    deadlinePanel.hidden=!ids.length;
    deadlineList.replaceChildren();
    count.textContent='';
    deadlineStatus.textContent='';
    setClassroomDeadlines([],[]);
    if(!ids.length) return;
    deadlineStatus.textContent='Checking Classroom…';
    try {
      const {deadlines}=await classroomRequest('deadlines',{ids});
      if(request!==deadlineRequest) return;
      setClassroomDeadlines(links,deadlines);
      count.textContent=deadlines.length ? '('+deadlines.length+')' : '';
      deadlineStatus.textContent=deadlines.length ? '' : 'No upcoming published deadlines.';
      const formatter=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/London'});
      for(const item of deadlines){
        const row=make('li','');
        const groups=links.filter(([,courseId])=>courseId===item.courseId).map(([id])=>activeClasses[id][1]);
        const title=make(item.link ? 'a' : 'strong','',item.title);
        if(item.link){
          title.href=item.link;
          title.target='_blank';
          title.rel='noopener noreferrer';
        }
        const date=item.due ? formatter.format(new Date(item.due)) : dateFormatter.format(new Date(item.date+'T00:00:00Z'));
        row.append(title,make('small','',groups.join(', ')+' · '+date));
        deadlineList.append(row);
      }
    } catch(error){
      if(request===deadlineRequest) deadlineStatus.textContent=error.message;
    }
  }

  select('open-classroom').onclick=()=>{
    classroomDialog.showModal();
    loadClassroom();
  };
  select('close-classroom').onclick=()=>{if(!saving) classroomDialog.close();};
  classroomForm.onsubmit=async event=>{
    event.preventDefault();
    const links=savedLinks();
    for(const field of linkFields()){
      if(field.value) links[field.dataset.classId]=field.value;
      else delete links[field.dataset.classId];
    }
    try {await saveValue('classroom-links',links);}
    catch(error) {classroomStatus.textContent=error.message;return;}
    classroomDialog.close();
    const settings=select('settings-dialog');
    if(settings.open) settings.close();
    select('open-settings').focus();
    deadlinePanel.open=true;
    loadDeadlines();
  };
  disconnect.onclick=async()=>{
    disconnect.disabled=true;
    try {
      await classroomRequest('disconnect',undefined,'POST');
      ++deadlineRequest;
      setClassroomDeadlines([],[]);
      deadlinePanel.hidden=true;
      deadlineList.replaceChildren();
      loadClassroom();
    } catch(error){
      classroomStatus.textContent=error.message;
    } finally {
      disconnect.disabled=false;
    }
  };

  const outcome=new URLSearchParams(location.search).get('classroom');
  if(outcome){
    history.replaceState(null,'',location.pathname);
    classroomDialog.showModal();
    if(outcome==='connected') loadClassroom();
    else {
      const messages={
        expired:'The Classroom sign-in session expired. Start the connection again in this browser tab.',
        policy:'Google Workspace policy blocked Classroom access. Ask your school administrator to check Classroom API access for the Teacher Planner OAuth app.',
        denied:'Google did not grant access. Retry and choose Allow on the Google consent screen.',
        authorization:'Google did not return an authorisation code. Start the connection again and check for an error on the Google screen.',
        client:'Google rejected the planner’s OAuth client. Check the Client ID and secret set in Netlify.',
        grant:'Google rejected the authorisation code. Retry from Settings and check the Classroom callback URL on the existing OAuth client.',
        token:'The planner could not exchange the Classroom authorisation code with Google. Try again.',
        scopes:'The previous connection could not verify Classroom access. Start the connection again.',
        'courses-access':'Google Classroom refused read access to your active courses. Check the Classroom API and your school’s app access settings.',
        'coursework-access':'Google Classroom let the planner list your courses but refused access to published coursework. Check the coursework permission and your school’s app access settings.',
        'no-active-course':'The planner could not find an active Classroom course you teach to verify coursework access.',
        'classroom-api':'The Classroom API could not verify access. Check that it is enabled in the planner’s Google Cloud project, then try again.',
        refresh:'Google did not provide ongoing Classroom access. Retry the connection and approve the consent prompt again.',
        profile:'The planner could not verify the Google account used to connect Classroom. Try again.',
        account:'Connect the same Google account you use to sign in to the planner.',
        storage:'Google approved Classroom access, but the planner could not save the connection in Netlify. Try again.'
      };
      classroomStatus.textContent=(Object.hasOwn(messages,outcome) ? messages[outcome] : 'Classroom could not be connected. Try again.')+' ('+(
        Object.hasOwn(messages,outcome) ? outcome : 'unknown'
      )+')';
      connect.hidden=false;
    }
  }
  loadDeadlines();
  window.addEventListener('planner-data-updated',loadDeadlines);
});
