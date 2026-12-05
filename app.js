const fileInput = document.querySelector('#csv-file');
const dropZone = document.querySelector('#drop-zone');
const fileStatus = document.querySelector('#file-status');
const errorMessage = document.querySelector('#error-message');
const passGrid = document.querySelector('#pass-grid');
const previewSubtitle = document.querySelector('#preview-subtitle');
const printButton = document.querySelector('#print-button');
const clearButton = document.querySelector('#clear-button');
const schoolNameInput = document.querySelector('#school-name');

let currentRows = [];
let sourceName = '';

const aliases = {
  student: ['student', 'studentname', 'child', 'childname', 'pupil', 'pupilname', 'nameofstudent', 'nameofchild', 'learner'],
  year: ['year', 'schoolyear', 'grade', 'class', 'yeargrade', 'gradelevel', 'classyear', 'form'],
  parent: ['parent', 'parentname', 'parents', 'parentsname', 'parentguardian', 'parentguardians', 'guardian', 'guardianname', 'familyname', 'contactname'],
  pickup: ['pickup', 'pickupperson', 'pickupname', 'authorizedpickup', 'authorizedperson', 'authorizedadult', 'collectby', 'collectedby', 'collector', 'alternatepickup', 'emergencypickup'],
  relationship: ['relationship', 'relation', 'pickuprelationship', 'relationshiptostudent', 'relationtostudent', 'howrelated']
};

function normalizeHeader(value) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseCSV(text) {
  const input = text.replace(/^\uFEFF/, '');
  const rows = [];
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
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      value = '';
    } else {
      value += char;
    }
  }
  row.push(value.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  if (quoted) throw new Error('One of the quoted cells is not closed. Check the CSV formatting and try again.');
  if (rows.length < 2) throw new Error('This CSV needs a header row and at least one student row.');

  const headers = rows[0].map((header) => header.trim());
  const indexes = {};
  for (const [field, names] of Object.entries(aliases)) {
    indexes[field] = headers.findIndex((header) => names.includes(normalizeHeader(header)));
  }
  if (indexes.student < 0) throw new Error('We couldn’t find a student name column. Try a header like “Student Name” or “Child”.');

  return rows.slice(1).map((cells) => {
    const get = (field) => indexes[field] < 0 ? '' : (cells[indexes[field]] || '').trim();
    return {
      student: get('student'),
      year: get('year'),
      parent: get('parent'),
      pickup: get('pickup'),
      relationship: get('relationship')
    };
  }).filter((record) => record.student);
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toLocaleUpperCase() || '★';
}

function renderPasses(rows) {
  currentRows = rows;
  const school = schoolNameInput.value.trim();
  passGrid.innerHTML = rows.map((person, index) => {
    const pickupName = person.pickup || person.parent || 'Please confirm with school';
    const pickupLabel = person.pickup ? 'TODAY’S PICKUP PERSON' : person.parent ? 'PARENT / GUARDIAN' : 'PICKUP CONTACT';
    const parentText = person.parent && person.pickup && person.parent !== person.pickup ? person.parent : '';
    const relationship = person.relationship ? ` · ${escapeHTML(person.relationship)}` : '';
    return `<article class="pass-card" aria-label="Pickup pass for ${escapeHTML(person.student)}">
      <div class="pass-topline"><span class="pass-brand"><span class="mini-mark">W</span> WELCOMEPASS</span><span class="pass-serial">PASS ${String(index + 1).padStart(3, '0')}</span></div>
      <div class="pass-school">${escapeHTML(school || 'SCHOOL PICKUP PASS')}</div>
      <div class="pass-main"><div class="student-avatar">${escapeHTML(initials(person.student))}</div><div class="student-details"><span class="micro-label">THIS PASS IS FOR</span><h3>${escapeHTML(person.student)}</h3><span class="student-year">${escapeHTML(person.year || 'Student')} ${person.year ? '<span>·</span> ' : ''}${person.year ? 'School year' : ''}</span></div></div>
      <div class="pass-divider"><span></span><i>✳</i><span></span></div>
      <div class="pickup-details"><div><span class="micro-label">${pickupLabel}</span><strong>${escapeHTML(pickupName)}</strong>${parentText ? `<small>Parent / guardian: ${escapeHTML(parentText)}</small>` : ''}<small>${person.relationship ? `Relationship: ${escapeHTML(person.relationship)}` : 'Please have this pass ready at pickup.'}</small></div><div class="pickup-stamp" aria-hidden="true">${escapeHTML(initials(pickupName))}</div></div>
      <div class="pass-footer"><span>THANK YOU FOR HELPING THEM GET HOME SAFELY</span><span>✦</span></div>
    </article>`;
  }).join('');
  previewSubtitle.textContent = `${rows.length} ${rows.length === 1 ? 'pass' : 'passes'}${sourceName ? ` · ${sourceName}` : ''}`;
  printButton.disabled = rows.length === 0;
  clearButton.hidden = rows.length === 0;
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function clearError() {
  errorMessage.textContent = '';
  errorMessage.hidden = true;
}

async function loadFile(file) {
  clearError();
  if (!file) return;
  if (!file.name.toLocaleLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
    showError('Please choose a CSV file. You can export Excel or Google Sheets as CSV first.');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showError('That file is over 5 MB. Please export a smaller class list.');
    return;
  }
  try {
    const rows = parseCSV(await file.text());
    if (!rows.length) throw new Error('No student names were found in the rows below the headers.');
    sourceName = file.name;
    fileStatus.textContent = `${file.name} · ${rows.length} ${rows.length === 1 ? 'student' : 'students'}`;
    renderPasses(rows);
  } catch (error) {
    showError(error.message || 'We couldn’t read that file. Please check that it is a valid CSV.');
  }
}

dropZone.addEventListener('click', (event) => {
  if (event.target.closest('input')) return;
  fileInput.click();
});
dropZone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    fileInput.click();
  }
});
fileInput.addEventListener('change', (event) => loadFile(event.target.files[0]));
for (const eventName of ['dragenter', 'dragover']) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add('is-dragging');
  });
}
for (const eventName of ['dragleave', 'drop']) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove('is-dragging');
  });
}
dropZone.addEventListener('drop', (event) => loadFile(event.dataTransfer.files[0]));

schoolNameInput.addEventListener('input', () => {
  if (currentRows.length) renderPasses(currentRows);
});
printButton.addEventListener('click', () => window.print());
document.querySelector('#demo-button').addEventListener('click', () => {
  clearError();
  sourceName = 'Sample class list';
  fileStatus.textContent = 'Sample list · 3 students';
  renderPasses([
    { student: 'Mila Chen', year: 'Year 2', parent: 'Sophie Chen', pickup: 'Sophie Chen', relationship: 'Mother' },
    { student: 'Theo Williams', year: 'Year 4', parent: 'Jordan Williams', pickup: 'Auntie Maya Williams', relationship: 'Aunt' },
    { student: 'Amara Patel', year: 'Kindergarten', parent: 'Ravi & Nisha Patel', pickup: 'Nisha Patel', relationship: 'Mother' }
  ]);
});
clearButton.addEventListener('click', () => {
  currentRows = [];
  sourceName = '';
  fileInput.value = '';
  fileStatus.textContent = 'Nothing uploaded yet';
  previewSubtitle.textContent = 'Your beautiful passes will appear here.';
  passGrid.innerHTML = '<div class="empty-state"><div class="empty-illustration" aria-hidden="true"><div class="empty-sun"></div><div class="empty-pass"><span>✳</span><i></i><i></i></div></div><strong>A little joy, coming right up.</strong><p>Import a spreadsheet or view the example to see your passes take shape.</p></div>';
  printButton.disabled = true;
  clearButton.hidden = true;
  clearError();
});
