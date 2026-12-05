const els = {
  csv: document.querySelector('#csv-file'),
  photos: document.querySelector('#photo-files'),
  logo: document.querySelector('#school-logo'),
  drop: document.querySelector('#drop-zone'),
  fileStatus: document.querySelector('#file-status'),
  photoStatus: document.querySelector('#photo-status'),
  logoStatus: document.querySelector('#logo-status'),
  error: document.querySelector('#error-message'),
  formError: document.querySelector('#form-error'),
  grid: document.querySelector('#pass-grid'),
  subtitle: document.querySelector('#preview-subtitle'),
  print: document.querySelector('#print-button'),
  clearAll: document.querySelector('#clear-all-button'),
  school: document.querySelector('#school-name'),
  form: document.querySelector('#manual-form'),
  student: document.querySelector('#manual-student'),
  year: document.querySelector('#manual-year'),
  id: document.querySelector('#manual-id'),
  parent: document.querySelector('#manual-parent'),
  pickup: document.querySelector('#manual-pickup'),
  relationship: document.querySelector('#manual-relationship'),
  photo: document.querySelector('#manual-photo')
};

let rows = [];
let csvName = '';
let photoFiles = [];
let logoFile = null;
const objectURLs = new Map();
const aliases = {
  student: ['student', 'studentname', 'child', 'childname', 'pupil', 'pupilname', 'nameofstudent', 'nameofchild', 'learner'],
  studentId: ['studentid', 'id', 'studentnumber', 'pupilid', 'pupilnumber'],
  year: ['year', 'schoolyear', 'grade', 'class', 'yeargrade', 'gradelevel', 'classyear', 'form'],
  parent: ['parent', 'parentname', 'parents', 'parentsname', 'parentguardian', 'parentguardians', 'guardian', 'guardianname', 'familyname', 'contactname'],
  pickup: ['pickup', 'pickupperson', 'pickupname', 'authorizedpickup', 'authorizedperson', 'authorizedadult', 'collectby', 'collectedby', 'collector', 'alternatepickup', 'emergencypickup'],
  relationship: ['relationship', 'relation', 'pickuprelationship', 'relationshiptostudent', 'relationtostudent', 'howrelated'],
  photo: ['photo', 'photofilename', 'image', 'imagefilename', 'photofile', 'studentphoto']
};

function normalize(value) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toLocaleUpperCase() || '★';
}

function parseCSV(text) {
  const input = text.replace(/^\uFEFF/, '');
  const output = [];
  let row = [];
  let value = '';
  let quoted = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        value += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        value += char;
      }
    } else if (char === '"' && value.length === 0) {
      quoted = true;
    } else if (char === ',') {
      row.push(value.trim());
      value = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i += 1;
      row.push(value.trim());
      if (row.some((cell) => cell !== '')) output.push(row);
      row = [];
      value = '';
    } else {
      value += char;
    }
  }
  row.push(value.trim());
  if (row.some((cell) => cell !== '')) output.push(row);

  if (quoted) throw new Error('A quoted CSV cell is not closed.');
  if (output.length < 2) throw new Error('The CSV needs a header row and at least one student row.');
  const headers = output[0].map((header) => header.trim());
  const indexes = {};
  for (const [field, names] of Object.entries(aliases)) {
    indexes[field] = headers.findIndex((header) => names.includes(normalize(header)));
  }
  if (indexes.student < 0) throw new Error('Could not find a Student Name column.');

  return output.slice(1).map((cells) => {
    const get = (field) => indexes[field] < 0 ? '' : (cells[indexes[field]] || '').trim();
    return {
      student: get('student'),
      studentId: get('studentId'),
      year: get('year'),
      parent: get('parent'),
      pickup: get('pickup'),
      relationship: get('relationship'),
      photo: get('photo'),
      manualPhoto: null
    };
  }).filter((record) => record.student);
}

function makeURL(file) {
  if (!objectURLs.has(file)) objectURLs.set(file, URL.createObjectURL(file));
  return objectURLs.get(file);
}

function filenameKey(name) {
  return normalize(name.replace(/\.[^.]+$/, ''));
}

function findPhoto(record) {
  if (record.manualPhoto) return makeURL(record.manualPhoto);
  const keys = [
    record.photo && filenameKey(record.photo),
    record.studentId && normalize(record.studentId),
    filenameKey(record.student)
  ].filter(Boolean);
  for (const key of keys) {
    const matches = photoFiles.filter((file) => filenameKey(file.name) === key);
    if (matches.length === 1) return makeURL(matches[0]);
  }
  return '';
}

function render() {
  const school = els.school.value.trim();
  const logoURL = logoFile ? makeURL(logoFile) : '';
  els.grid.innerHTML = rows.map((person, index) => {
    const photoURL = findPhoto(person);
    const pickupName = person.pickup || person.parent || 'Please confirm with school';
    const pickupLabel = person.pickup ? 'TODAY’S PICKUP PERSON' : person.parent ? 'PARENT / GUARDIAN' : 'PICKUP CONTACT';
    const parentText = person.parent && person.pickup && person.parent !== person.pickup ? person.parent : '';
    const portrait = photoURL
      ? `<img class="student-avatar student-photo" src="${photoURL}" alt="Photo of ${escapeHTML(person.student)}">`
      : `<div class="student-avatar" aria-hidden="true">${escapeHTML(initials(person.student))}</div>`;
    const logo = logoURL ? `<img class="school-logo" src="${logoURL}" alt="${escapeHTML(school || 'School')} logo">` : '';

    return `<article class="pass-card" aria-label="Pickup pass for ${escapeHTML(person.student)}">
      <div class="pass-topline">${logo}<span class="pass-brand"><span class="mini-mark">W</span> WELCOMEPASS</span><span class="pass-serial">PASS ${String(index + 1).padStart(3, '0')}</span></div>
      <div class="pass-school">${escapeHTML(school || 'SCHOOL PICKUP PASS')}</div>
      <div class="pass-main">${portrait}<div class="student-details"><span class="micro-label">THIS PASS IS FOR</span><h3>${escapeHTML(person.student)}</h3><span class="student-year">${escapeHTML(person.year || 'Student')}${person.year ? ' · School year' : ''}</span></div></div>
      <div class="pass-divider"><span></span><i>✳</i><span></span></div>
      <div class="pickup-details"><div><span class="micro-label">${pickupLabel}</span><strong>${escapeHTML(pickupName)}</strong>${parentText ? `<small>Parent / guardian: ${escapeHTML(parentText)}</small>` : ''}<small>${person.relationship ? `Relationship: ${escapeHTML(person.relationship)}` : 'Please have this pass ready at pickup.'}</small></div><div class="pickup-stamp" aria-hidden="true">${escapeHTML(initials(pickupName))}</div></div>
      <div class="pass-footer"><span>THANK YOU FOR HELPING THEM GET HOME SAFELY</span><span>✦</span></div>
    </article>`;
  }).join('');

  const photoCount = rows.filter((person) => findPhoto(person)).length;
  els.subtitle.textContent = `${rows.length} ${rows.length === 1 ? 'pass' : 'passes'}${photoCount ? ` · ${photoCount} photo${photoCount === 1 ? '' : 's'}` : ''}${csvName ? ` · ${csvName}` : ''}${logoFile ? ' · logo added' : ''}`;
  els.print.disabled = rows.length === 0;
  els.clearAll.hidden = rows.length === 0;
}

function showError(element, message) {
  element.textContent = message;
  element.hidden = false;
}

function clearErrors() {
  for (const element of [els.error, els.formError]) {
    element.textContent = '';
    element.hidden = true;
  }
}

async function loadCSV(file) {
  clearErrors();
  if (!file) return;
  if (!file.name.toLocaleLowerCase().endsWith('.csv')) {
    showError(els.error, 'Please choose a CSV file.');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showError(els.error, 'The CSV is over 5 MB.');
    return;
  }
  try {
    const importedRows = parseCSV(await file.text());
    if (!importedRows.length) throw new Error('No student names were found.');
    rows = [...rows, ...importedRows];
    csvName = file.name;
    els.fileStatus.textContent = `${file.name} · ${importedRows.length} students added`;
    render();
  } catch (error) {
    showError(els.error, error.message || 'Could not read the CSV.');
  }
}

function setPhotos(files) {
  clearErrors();
  const selected = Array.from(files || []);
  const invalid = selected.find((file) => !file.type.startsWith('image/'));
  const oversized = selected.find((file) => file.size > 5 * 1024 * 1024);
  if (invalid) {
    showError(els.error, `“${invalid.name}” is not an image.`);
    return;
  }
  if (oversized) {
    showError(els.error, `“${oversized.name}” is over 5 MB.`);
    return;
  }
  photoFiles = selected;
  els.photoStatus.textContent = selected.length ? `${selected.length} photo${selected.length === 1 ? '' : 's'} selected` : 'No photos selected';
  render();
}

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearErrors();
  const student = els.student.value.trim();
  const photo = els.photo.files[0] || null;
  if (!student) {
    showError(els.formError, 'Enter a student name.');
    return;
  }
  if (photo && !photo.type.startsWith('image/')) {
    showError(els.formError, 'Choose an image file for the student photo.');
    return;
  }
  if (photo && photo.size > 5 * 1024 * 1024) {
    showError(els.formError, 'The photo is over 5 MB.');
    return;
  }
  rows.push({
    student,
    studentId: els.id.value.trim(),
    year: els.year.value.trim(),
    parent: els.parent.value.trim(),
    pickup: els.pickup.value.trim(),
    relationship: els.relationship.value.trim(),
    photo: '',
    manualPhoto: photo
  });
  render();
  els.form.reset();
  els.student.focus();
});

document.querySelector('#reset-form-button').addEventListener('click', () => {
  els.form.reset();
  clearErrors();
  els.student.focus();
});
els.school.addEventListener('input', render);
els.logo.addEventListener('change', (event) => {
  clearErrors();
  const file = event.target.files[0] || null;
  if (!file) {
    logoFile = null;
    els.logoStatus.textContent = 'No logo selected';
    render();
    return;
  }
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    showError(els.error, 'Use a PNG, JPG, WebP or GIF under 5 MB.');
    els.logo.value = '';
    return;
  }
  logoFile = file;
  els.logoStatus.textContent = `${file.name} selected`;
  render();
});
els.csv.addEventListener('change', (event) => loadCSV(event.target.files[0]));
els.photos.addEventListener('change', (event) => setPhotos(event.target.files));
els.drop.addEventListener('click', () => els.csv.click());
els.drop.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    els.csv.click();
  }
});
for (const eventName of ['dragenter', 'dragover']) {
  els.drop.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.drop.classList.add('is-dragging');
  });
}
for (const eventName of ['dragleave', 'drop']) {
  els.drop.addEventListener(eventName, (event) => {
    event.preventDefault();
    els.drop.classList.remove('is-dragging');
  });
}
els.drop.addEventListener('drop', (event) => loadCSV(event.dataTransfer.files[0]));
els.print.addEventListener('click', () => window.print());
els.clearAll.addEventListener('click', () => {
  rows = [];
  csvName = '';
  photoFiles = [];
  logoFile = null;
  els.csv.value = '';
  els.photos.value = '';
  els.logo.value = '';
  els.fileStatus.textContent = 'Nothing uploaded yet';
  els.photoStatus.textContent = 'No photos selected';
  els.logoStatus.textContent = 'No logo selected';
  els.grid.innerHTML = '<div class="empty-state"><strong>Your first pass is ready to be made.</strong><p>Enter a student or import a class list to begin.</p></div>';
  els.subtitle.textContent = 'Your beautiful passes will appear here.';
  els.print.disabled = true;
  els.clearAll.hidden = true;
  clearErrors();
});
document.querySelector('#template-button').addEventListener('click', () => {
  const content = 'Student Name,Year / Grade,Parent / Guardian Name,Pickup Person,Relationship,Student ID,Photo Filename\r\n,,,,,,\r\n';
  const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'welcomepass-class-list-template.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
window.addEventListener('pagehide', () => objectURLs.forEach((url) => URL.revokeObjectURL(url)));
