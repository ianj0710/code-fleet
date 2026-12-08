const driveButton=select('add-drive-resource');
const driveFeedback=select('drive-feedback');
const driveScope='https://www.googleapis.com/auth/drive.file';
let driveReady;

function loadGoogleScript(url){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const timeout=setTimeout(()=>{script.remove();reject(new Error('Google did not respond.'));},12000);
    script.src=url;
    script.async=true;
    script.onload=()=>{clearTimeout(timeout);resolve();};
    script.onerror=()=>{clearTimeout(timeout);script.remove();reject(new Error('Google could not be loaded.'));};
    document.head.append(script);
  });
}

async function prepareDrive(){
  driveButton.disabled=true;
  driveFeedback.textContent='Loading Google Drive…';
  try {
    if(!driveReady){
      driveReady=Promise.all([
        window.google?.accounts?.oauth2 || loadGoogleScript('https://accounts.google.com/gsi/client'),
        window.gapi || loadGoogleScript('https://apis.google.com/js/api.js')
      ]).then(()=>new Promise((resolve,reject)=>window.gapi.load('picker',{
        callback:resolve,onerror:reject,timeout:10000,ontimeout:reject
      })));
    }
    await driveReady;
    driveButton.onclick=openDrive;
    driveFeedback.textContent='';
  } catch {
    driveReady=null;
    driveButton.onclick=prepareDrive;
    driveFeedback.textContent='Google Drive did not load. Try the button again, or paste a link.';
  } finally {
    driveButton.disabled=false;
  }
}

function openDrive(){
  if(saving) return;
  const config=plannerProfile.drivePicker;
  const planKey=activePlan;
  driveButton.disabled=true;
  driveFeedback.textContent='Opening Google Drive…';
  const stillEditing=()=>editor.open && activePlan===planKey;
  const showError=()=>{
    driveButton.disabled=false;
    if(stillEditing()) driveFeedback.textContent='Could not open Google Drive. Try again or paste a link.';
  };
  try {
    const client=window.google.accounts.oauth2.initTokenClient({
      client_id:config.clientId,scope:driveScope,login_hint:config.loginHint,
      include_granted_scopes:false,
      error_callback:showError,
      callback:response=>{
        driveButton.disabled=false;
        if(!stillEditing() || saving) return;
        if(response.error || !response.access_token){showError();return;}
        showDrivePicker(response.access_token,config,showError);
      }
    });
    client.requestAccessToken({prompt:''});
  } catch {showError();}
}

function showDrivePicker(token,config,showError){
  const picker=window.google.picker;
  const planner=select('planner');
  const header=document.querySelector('header');
  let chooser;
  const restore=()=>{
    delete editor.dataset.picking;
    planner.inert=false;
    header.inert=false;
    if(!editor.open) editor.showModal();
    driveButton.focus();
  };
  try {
    // The Picker lives outside the editor, so the editor must leave the modal top layer.
    chooser=new picker.PickerBuilder()
      .addView(new picker.DocsView(picker.ViewId.DOCS).setMode(picker.DocsViewMode.LIST))
      .addView(new picker.DocsView(picker.ViewId.DOCS).setEnableDrives(true).setMode(picker.DocsViewMode.LIST))
      .enableFeature(picker.Feature.MULTISELECT_ENABLED)
      .setOAuthToken(token).setDeveloperKey(config.apiKey).setAppId(config.appId)
      .setOrigin(window.location.origin).setTitle('Choose lesson resources')
      .setCallback(result=>{
        if(result.action===picker.Action.LOADED) return;
        restore();
        if(result.action===picker.Action.PICKED){
          const added=addDriveResources(result.docs || []);
          driveFeedback.textContent=added ? (added===1 ? 'Resource added.' : 'Resources added.')+' Save the lesson to keep your changes.' : 'No new links added.';
        } else {
          driveFeedback.textContent=result.action===picker.Action.CANCEL ? '' : 'Google Drive reported an error. Try again or paste a link.';
        }
      }).build();
    editor.dataset.picking='true';
    editor.close();
    planner.inert=true;
    header.inert=true;
    chooser.setVisible(true);
  } catch {
    if(editor.dataset.picking) restore();
    showError();
  }
}

editor.addEventListener('planner-lesson-open',()=>{
  if(!plannerProfile.drivePicker) return;
  driveButton.hidden=false;
  prepareDrive();
});
