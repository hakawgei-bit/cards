const els = {
  csv: document.querySelector('#csv-file'), photos: document.querySelector('#photo-files'), logo: document.querySelector('#school-logo'),
  drop: document.querySelector('#drop-zone'), fileStatus: document.querySelector('#file-status'), photoStatus: document.querySelector('#photo-status'), logoStatus: document.querySelector('#logo-status'),
  error: document.querySelector('#error-message'), formError: document.querySelector('#form-error'), grid: document.querySelector('#pass-grid'), subtitle: document.querySelector('#preview-subtitle'),
  print: document.querySelector('#print-button'), clearAll: document.querySelector('#clear-all-button'), school: document.querySelector('#school-name'),
  form: document.querySelector('#manual-form'), student: document.querySelector('#manual-student'), year: document.querySelector('#manual-year'), id: document.querySelector('#manual-id'),
  parent: document.querySelector('#manual-parent'), pickup: document.querySelector('#manual-pickup'), relationship: document.querySelector('#manual-relationship'), photo: document.querySelector('#manual-photo')
};
let rows = [];
let csvName = '';
let photoFiles = [];
let manualPhoto = null;
let logoFile = null;
const objectURLs = new Map();
const aliases = {
  student:['student','studentname','child','childname','pupil','pupilname','nameofstudent','nameofchild','learner'], studentId:['studentid','id','studentnumber','pupilid','pupilnumber'],
  year:['year','schoolyear','grade','class','yeargrade','gradelevel','classyear','form'], parent:['parent','parentname','parents','parentsname','parentguardian','parentguardians','guardian','guardianname','familyname','contactname'],
  pickup:['pickup','pickupperson','pickupname','authorizedpickup','authorizedperson','authorizedadult','collectby','collectedby','collector','alternatepickup','emergencypickup'], relationship:['relationship','relation','pickuprelationship','relationshiptostudent','relationtostudent','howrelated'], photo:['photo','photofilename','image','imagefilename','photofile','studentphoto']
};
function normalize(value) { return value.toLocaleLowerCase().replace(/[^a-z0-9]/g, ''); }
function escapeHTML(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function initials(name) { return name.trim().split(/\s+/).slice(0,2).map(p => p[0] || '').join('').toUpperCase() || '★'; }
function csvParse(text) {
  const input=text.replace(/^\uFEFF/,''), out=[]; let row=[], value='', quoted=false;
  for(let i=0;i<input.length;i++) { const c=input[i]; if(quoted){if(c==='"'&&input[i+1]==='"'){value+='"';i++;}else if(c==='"')quoted=false;else value+=c;} else if(c==='"'&&value.length===0)quoted=true; else if(c===','){row.push(value.trim());value='';} else if(c==='\n'||c==='\r'){if(c==='\r'&&input[i+1]==='\n')i++;row.push(value.trim());if(row.some(x=>x!==''))out.push(row);row=[];value='';}else value+=c; }
  row.push(value.trim());if(row.some(x=>x!==''))out.push(row);
  if(quoted)throw new Error('A quoted CSV cell is not closed.'); if(out.length<2)throw new Error('The CSV needs a header row and at least one student row.');
  const headers=out[0].map(h=>h.trim()), index={}; for(const [field,names] of Object.entries(aliases))index[field]=headers.findIndex(h=>names.includes(normalize(h))); if(index.student<0)throw new Error('Could not find a Student Name column.');
  return out.slice(1).map(cells=>{const get=f=>index[f]<0?'':(cells[index[f]]||'').trim();return{student:get('student'),studentId:get('studentId'),year:get('year'),parent:get('parent'),pickup:get('pickup'),relationship:get('relationship'),photo:get('photo')};}).filter(r=>r.student);
}
function keyFromFilename(name){return normalize(name.replace(/\.[^.]+$/,''));}
function makeURL(file){if(!objectURLs.has(file))objectURLs.set(file,URL.createObjectURL(file));return objectURLs.get(file);}
function findPhoto(record){
  if(record.manualPhoto)return makeURL(record.manualPhoto);
  const keys=[record.photo&&keyFromFilename(record.photo),record.studentId&&normalize(record.studentId),keyFromFilename(record.student)].filter(Boolean);
  for(const key of keys){const matches=photoFiles.filter(f=>keyFromFilename(f.name)===key);if(matches.length===1)return makeURL(matches[0]);}
  return '';
}
function render(){
  const school=els.school.value.trim();
  const logoURL=logoFile?makeURL(logoFile):'';
  els.grid.innerHTML=rows.map((person,index)=>{
    const photo=findPhoto(person); const pickup=person.pickup||person.parent||'Please confirm with school';
    const pickupLabel=person.pickup?'TODAY’S PICKUP PERSON':person.parent?'PARENT / GUARDIAN':'PICKUP CONTACT';
    const parentText=person.parent&&person.pickup&&person.parent!==person.pickup?person.parent:'';
    const avatar=photo?`<img class="student-avatar student-photo" src="${photo}" alt="Photo of ${escapeHTML(person.student)}">`:`<div class="student-avatar">${escapeHTML(initials(person.student))}</div>`;
    const logo=logoURL?`<img class="school-logo" src="${logoURL}" alt="${escapeHTML(school||'School')} logo">`:'';
    return `<article class="pass-card" aria-label="Pickup pass for ${escapeHTML(person.student)}"><div class="pass-topline">${logo}<span class="pass-brand"><span class="mini-mark">W</span> WELCOMEPASS</span><span class="pass-serial">PASS ${String(index+1).padStart(3,'0')}</span></div><div class="pass-school">${escapeHTML(school||'SCHOOL PICKUP PASS')}</div><div class="pass-main">${avatar}<div class="student-details"><span class="micro-label">THIS PASS IS FOR</span><h3>${escapeHTML(person.student)}</h3><span class="student-year">${escapeHTML(person.year||'Student')}${person.year?' · School year':''}</span></div></div><div class="pass-divider"><span></span><i>✳</i><span></span></div><div class="pickup-details"><div><span class="micro-label">${pickupLabel}</span><strong>${escapeHTML(pickup)}</strong>${parentText?`<small>Parent / guardian: ${escapeHTML(parentText)}</small>`:''}<small>${person.relationship?`Relationship: ${escapeHTML(person.relationship)}`:'Please have this pass ready at pickup.'}</small></div><div class="pickup-stamp">${escapeHTML(initials(pickup))}</div></div><div class="pass-footer"><span>THANK YOU FOR HELPING THEM GET HOME SAFELY</span><span>✦</span></div></article>`;
  }).join('');
  els.subtitle.textContent=`${rows.length} ${rows.length===1?'pass':'passes'}${csvName?` · ${csvName}`:''}${logoFile?' · logo added':''}`;
  els.print.disabled=rows.length===0; els.clearAll.hidden=rows.length===0;
}
function showError(el,message){el.textContent=message;el.hidden=false;} function clearError(){els.error.hidden=true;els.error.textContent='';els.formError.hidden=true;els.formError.textContent='';}
async function loadCSV(file){clearError();if(!file)return;if(!file.name.toLowerCase().endsWith('.csv')){showError(els.error,'Please choose a CSV file.');return;}if(file.size>5*1024*1024){showError(els.error,'The CSV is over 5 MB.');return;}try{const newRows=csvParse(await file.text());if(!newRows.length)throw new Error('No student names were found.');rows=[...rows,...newRows];csvName=file.name;els.fileStatus.textContent=`${file.name} · ${newRows.length} students added`;render();}catch(error){showError(els.error,error.message||'Could not read the CSV.');}}
function setPhotos(files){clearError();const selected=Array.from(files||[]);const bad=selected.find(f=>!f.type.startsWith('image/'));const large=selected.find(f=>f.size>5*1024*1024);if(bad){showError(els.error,`“${bad.name}” is not an image.`);return;}if(large){showError(els.error,`“${large.name}” is over 5 MB.`);return;}photoFiles=selected;els.photoStatus.textContent=selected.length?`${selected.length} photo${selected.length===1?'':'s'} selected`:'No photos selected';render();}
els.form.addEventListener('submit',event=>{event.preventDefault();clearError();const student=els.student.value.trim();if(!student){showError(els.formError,'Enter a student name.');return;}const photo=els.photo.files[0];if(photo&&photo.size>5*1024*1024){showError(els.formError,'The photo is over 5 MB.');return;}rows.push({student,studentId:els.id.value.trim(),year:els.year.value.trim(),parent:els.parent.value.trim(),pickup:els.pickup.value.trim(),relationship:els.relationship.value.trim(),manualPhoto:photo||null,photo:''});render();els.form.reset();els.student.focus();});
document.querySelector('#reset-form-button').addEventListener('click',()=>{els.form.reset();clearError();els.student.focus();});
els.school.addEventListener('input',render);els.logo.addEventListener('change',event=>{clearError();const file=event.target.files[0];if(!file){logoFile=null;els.logoStatus.textContent='No logo selected';render();return;}if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>5*1024*1024){showError(els.error,'Use a PNG, JPG, WebP or GIF under 5 MB.');els.logo.value='';return;}logoFile=file;els.logoStatus.textContent=`${file.name} selected`;render();});
els.csv.addEventListener('change',e=>loadCSV(e.target.files[0]));els.photos.addEventListener('change',e=>setPhotos(e.target.files));
els.drop.addEventListener('click',()=>els.csv.click());els.drop.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ') {e.prevent.preventDefault();els.csv.click();}});for(const name of ['dragenter','dragover'])els.drop.addEventListener(name,e=>{e.preventDefault();els.drop.classList.add('is-dragging');});for(const name of ['dragleave','drop'])els.drop.addEventListener(name,e=>{e.preventDefault();els.drop.classList.remove('is-dragging');});els.drop.addEventListener('drop',e=>loadCSV(e.dataTransfer.files[0]););
els.print.addEventListener('click',()=>window.print());els.clearAll.addEventListener('click',()=>{rows=[];csvName='';els.csv.value='';els.photos.value='';photoFiles=[];els.fileStatus.textContent='Nothing uploaded yet';els.photoStatus.textContent='No photos selected';els.grid.innerHTML='<div class="empty-state"><strong>Your first pass is ready to be made.</strong><p>Enter a student or import a class list to begin.</p></div>';els.subtitle.textContent='Your beautiful passes will appear here.';els.print.disabled=true;els.clearAll.hidden=true;clearError();});
document.querySelector('#template-button').addEventListener('click',()=>{const content='Student Name,Year / Grade,Parent / Guardian Name,Pickup Person,Relationship,Student ID,Photo Filename\r\n,,,,,,\r\n';const url=URL.createObjectURL(new Blob(['\uFEFF'+content],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='welcomepass-class-list-template.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
window.addEventListener('pagehide',()=>objectURLs.forEach(url=>URL.revokeObjectURL(url)));
