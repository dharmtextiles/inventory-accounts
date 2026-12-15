/* Google Drive storage for the standalone (GitHub Pages) version.
   Provides the small `window.claude` interface the app already uses (permissions, mcp, downloads),
   backed by Google Identity Services + the Drive REST API.
   Scope: drive.file  -> the app can only see files it created itself, in a folder called "Inventory Accounts Data". */
(function(){
 var CFG=window.IA_CONFIG||{},CID=CFG.GOOGLE_CLIENT_ID||'',FOLDER=CFG.DRIVE_FOLDER_NAME||'Inventory Accounts Data';
 var SCOPE='https://www.googleapis.com/auth/drive.file openid email';
 var tok=null,exp=0,folderId=null,gis=null,email=localStorage.getItem('ia_g_email')||'';
 window.IA_STANDALONE=true;window.IA_EMAIL=email;
 function authMsg(x){return x==='popup_failed_to_open'?'Your browser blocked the Google sign-in window. Allow pop-ups for this site, then press the button again.':x==='popup_closed'?'The Google sign-in window was closed before it finished.':'Google sign-in failed ('+x+').'}
 function err(code,msg){var e=new Error(msg);e.code=code;return e}
 function loadGis(){return gis||(gis=new Promise(function(res,rej){var s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=res;s.onerror=function(){gis=null;rej(err('offline','Could not load Google sign-in. Check your internet connection.'))};document.head.appendChild(s)}))}
 function getToken(interactive){
  if(!CID||/PASTE|YOUR_/.test(CID))return Promise.reject(err('not_configured','Google sign-in is not set up yet. Put your Client ID in config.js.'));
  if(tok&&Date.now()<exp-60000)return Promise.resolve(tok);
  return loadGis().then(function(){return new Promise(function(res,rej){
   var done=false,to=setTimeout(function(){if(!done){done=true;rej(err('needs_reauth','Google sign-in did not finish'))}},interactive?120000:10000);
   var tc=google.accounts.oauth2.initTokenClient({client_id:CID,scope:SCOPE,
    callback:function(r){if(done)return;done=true;clearTimeout(to);if(r.error)return rej(err('needs_reauth',r.error==='access_denied'?'Google access was not allowed. Press Connect Google Drive again and tick the box that allows access to Drive files.':authMsg(r.error)));tok=r.access_token;exp=Date.now()+(r.expires_in||3600)*1000;who();res(tok)},
    error_callback:function(e){if(done)return;done=true;clearTimeout(to);rej(err('needs_reauth',authMsg((e&&e.type)||'unknown')))}});
   tc.requestAccessToken({prompt:interactive&&!email?'consent':'',login_hint:email||undefined})})})}
 function who(){fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+tok}}).then(function(r){return r.json()}).then(function(u){if(u&&u.email){email=u.email;window.IA_EMAIL=email;localStorage.setItem('ia_g_email',email)}}).catch(function(){})}
 function api(url,opt){opt=opt||{};return getToken(false).catch(function(){throw err('needs_reauth','Press Connect Google Drive to sign in.')}).then(function(t){
  opt.headers=Object.assign({Authorization:'Bearer '+t},opt.headers||{});
  return fetch(url,opt).then(function(r){if(r.status===401){tok=null;throw err('needs_reauth','Signed out of Google')}if(!r.ok)return r.text().then(function(x){var m='';try{var j=JSON.parse(x),e=j.error||{};m=(e.message||'')+((e.errors&&e.errors[0]&&e.errors[0].reason)?' ('+e.errors[0].reason+')':'');if(/accessNotConfigured|SERVICE_DISABLED/i.test(x))m='The Google Drive API is not turned on for your Google Cloud project. In Google Cloud Console open APIs & Services, then Library, search for Google Drive API and press Enable.'}catch(z){m=x.slice(0,160)}throw err('tool_error',m||('Google Drive error '+r.status))});return r})})}
 var D='https://www.googleapis.com/drive/v3/files';
 function qs(o){return Object.keys(o).filter(function(k){return o[k]!==undefined}).map(function(k){return encodeURIComponent(k)+'='+encodeURIComponent(o[k])}).join('&')}
 function folder(){if(folderId)return Promise.resolve(folderId);
  var q="name = '"+FOLDER.replace(/'/g,"\\'")+"' and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
  return api(D+'?'+qs({q:q,fields:'files(id)',spaces:'drive',pageSize:1})).then(function(r){return r.json()}).then(function(j){
   if(j.files&&j.files.length){folderId=j.files[0].id;return folderId}
   return api(D+'?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:FOLDER,mimeType:'application/vnd.google-apps.folder'})}).then(function(r){return r.json()}).then(function(f){folderId=f.id;return folderId})})}
 var tools={
  create_file:function(i){return folder().then(function(fid){
   var text=i.textContent;var p=Promise.resolve(text);
   if(text==null&&i.base64Content&&i.base64Content.$file&&i.base64Content.$file.data)p=i.base64Content.$file.data.text();
   return p.then(function(t){var b='ia'+Math.random().toString(36).slice(2),meta=JSON.stringify({name:i.title,parents:[fid],mimeType:'application/json'});
    var body='--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+meta+'\r\n--'+b+'\r\nContent-Type: application/json\r\n\r\n'+t+'\r\n--'+b+'--';
    return api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:body}).then(function(r){return r.json()}).then(function(j){return {payload:{id:j.id,title:j.name}}})})})},
  search_files:function(i){var m=/title contains '([^']*)'/.exec(i.query||''),t=m?m[1]:'';
   return folder().then(function(fid){var q="'"+fid+"' in parents and trashed = false"+(t?" and name contains '"+t.replace(/'/g,"\\'")+"'":'');
    return api(D+'?'+qs({q:q,fields:'nextPageToken,files(id,name,createdTime,size)',pageSize:Math.min(+i.pageSize||100,1000),pageToken:i.pageToken||undefined,orderBy:'createdTime desc'})).then(function(r){return r.json()}).then(function(j){
     return {payload:{files:(j.files||[]).map(function(f){return {id:f.id,title:f.name,createdTime:f.createdTime,fileSize:f.size}}),nextPageToken:j.nextPageToken}}})})},
  download_file_content:function(i){return api(D+'/'+encodeURIComponent(i.fileId)+'?alt=media').then(function(r){return r.text()}).then(function(t){return {payload:t}})},
  trash_file:function(i){return api(D+'/'+encodeURIComponent(i.fileId),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})}).then(function(){return {payload:{ok:true}}})}
 };
 var mcp={listTools:function(){return Promise.resolve({fileArgs:true})},callTool:function(server,tool,input){var f=tools[tool];return f?f(input||{}):Promise.reject(err('tool_error','Unknown action '+tool))}};
 var perm={state:function(){return Promise.resolve(tok&&Date.now()<exp-60000?'granted':'prompt')},
  request:function(){return getToken(true).then(function(){window.IA_LAST_ERROR='';return {'mcp:Google Drive':'granted'}},function(e){window.IA_LAST_ERROR=(e&&e.message)||'';return {'mcp:Google Drive':'denied'}})}};
 var dl={save:function(o){var b=o.data instanceof Blob?o.data:new Blob([o.data],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);return Promise.resolve()}};
 if(CID&&!/PASTE|YOUR_/.test(CID))loadGis().catch(function(){});
 window.claude={use:function(n){return Promise.resolve(n==='mcp'?mcp:n==='permissions'?perm:n==='downloads'?dl:null)}};
 window.IA_SIGNOUT=function(){try{if(tok&&window.google&&google.accounts)google.accounts.oauth2.revoke(tok,function(){})}catch(e){}tok=null;exp=0;folderId=null;email='';window.IA_EMAIL='';localStorage.removeItem('ia_g_email')};
 /* try to renew the sign-in quietly; if the browser needs a tap, the status badge asks for one */
 function quiet(){if(email&&(!tok||Date.now()>exp-300000))getToken(false).catch(function(){})}
 if(email)setTimeout(quiet,1500);setInterval(quiet,240000);
 document.addEventListener('visibilitychange',function(){if(!document.hidden)quiet()});
 document.addEventListener('click',function(e){var t=e.target;if(t&&t.id==='stSync'){getToken(true).then(function(){if(window.sySync)window.sySync(true)}).catch(function(){})}});

 /* When the hour is up, the next tap or key press quietly renews the sign-in (a returning user sees no consent screen). */
 var renewing=false,lastTry=0;
 function gesture(){if(!email||renewing||(tok&&Date.now()<exp-120000)||Date.now()-lastTry<120000)return;renewing=true;lastTry=Date.now();
  getToken(true).then(function(){if(window.sySync)window.sySync(false)}).catch(function(){}).then(function(){renewing=false})}
 document.addEventListener('pointerdown',gesture,true);document.addEventListener('keydown',gesture,true);
})();
