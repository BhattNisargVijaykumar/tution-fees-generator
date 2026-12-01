/**
 * TUITION INVOICE GENERATOR
 * Pure JavaScript Application Logic
 * Supports:
 * - Institute settings (Name, Tagline, Address/Contact, Logo upload, Signature upload)
 * - Auto-incrementing Invoice Number with prefix
 * - Default today's date + manual date selection
 * - Multiple subject / fee line items with dynamic Add/Remove
 * - Real-time calculation of Subtotal, Discount, Grand Total, Paid, and Remaining Balance
 * - LocalStorage persistence for settings & invoice records
 * - Client-side high-quality PDF generation & local save via html2pdf.js
 * - Direct window.print support
 */

// Default settings if not yet saved in localStorage
const DEFAULT_SETTINGS = {
  instituteName: 'Creative Concepts',
  tagline: '"Learn Creatively, Succeed Naturally"',
  contactInfo: 'Ahmedabad, Gujarat | Phone: +91 98765 43210',
  logoDataUrl: '',
  signatureDataUrl: '',
  invoicePrefix: 'INV',
  nextSeq: 1,
  currency: '₹',
  standardSubjects: []
};

// Monotonic ID generator for line items and standard presets
let nextUniqueIdCounter = Date.now();
function generateUniqueId() {
  return ++nextUniqueIdCounter;
}

// Application State
let appSettings = { ...DEFAULT_SETTINGS, standardSubjects: [] };
let currentItems = [
  { id: generateUniqueId(), name: '', rate: '' }
];
let invoiceHistory = [];

// Settings Preset Editor Draft State
let editingPresetId = null;
let draftPresetSubjects = [];

// DOM Element References
const elements = {
  // Navigation / Header
  btnSettingsToggle: document.getElementById('btnSettingsToggle'),
  btnHistoryToggle: document.getElementById('btnHistoryToggle'),
  btnGeneratePdf: document.getElementById('btnGeneratePdf'),
  btnDownloadPdfBottom: document.getElementById('btnDownloadPdfBottom'),
  btnPrintDirect: document.getElementById('btnPrintDirect'),
  btnZoomToggle: document.getElementById('btnZoomToggle'),

  // Invoice Form Fields
  editorPanel: document.getElementById('editorPanel'),
  previewPanel: document.getElementById('previewPanel'),
  tabBtnEditor: document.getElementById('tabBtnEditor'),
  tabBtnPreview: document.getElementById('tabBtnPreview'),
  invoiceNumber: document.getElementById('invoiceNumber'),
  invoiceDate: document.getElementById('invoiceDate'),
  studentName: document.getElementById('studentName'),
  studentContact: document.getElementById('studentContact'),
  academicType: document.getElementById('academicType'),
  academicNumber: document.getElementById('academicNumber'),
  academicNumberLabel: document.getElementById('academicNumberLabel'),
  standardSuggestionsList: document.getElementById('standardSuggestionsList'),
  defaultSubjectsPicker: document.getElementById('defaultSubjectsPicker'),
  defaultSubjectsTitle: document.getElementById('defaultSubjectsTitle'),
  defaultSubjectsChips: document.getElementById('defaultSubjectsChips'),
  btnAddAllDefaultSubjects: document.getElementById('btnAddAllDefaultSubjects'),
  defaultSubjectNamesList: document.getElementById('defaultSubjectNamesList'),
  itemsTableBody: document.getElementById('itemsTableBody'),
  btnAddItem: document.getElementById('btnAddItem'),
  notesInput: document.getElementById('notesInput'),
  discountAmount: document.getElementById('discountAmount'),
  paidAmount: document.getElementById('paidAmount'),
  paymentMode: document.getElementById('paymentMode'),
  formSubtotal: document.getElementById('formSubtotal'),
  formGrandTotal: document.getElementById('formGrandTotal'),
  formBalance: document.getElementById('formBalance'),
  displayInvoiceNumBadge: document.getElementById('displayInvoiceNumBadge'),
  btnResetForm: document.getElementById('btnResetForm'),
  btnSaveInvoice: document.getElementById('btnSaveInvoice'),

  // Live Preview Elements
  invoicePaper: document.getElementById('invoicePaper'),
  invoiceSheetScaler: document.getElementById('invoiceSheetScaler'),
  previewViewport: document.getElementById('previewViewport'),
  invInstituteName: document.getElementById('invInstituteName'),
  invTagline: document.getElementById('invTagline'),
  invInstituteContact: document.getElementById('invInstituteContact'),
  invLogoImg: document.getElementById('invLogoImg'),
  invLogoFallback: document.getElementById('invLogoFallback'),
  invDisplayNumber: document.getElementById('invDisplayNumber'),
  invDisplayDate: document.getElementById('invDisplayDate'),
  invStudentName: document.getElementById('invStudentName'),
  invStudentMeta: document.getElementById('invStudentMeta'),
  invPreviewTableBody: document.getElementById('invPreviewTableBody'),
  invNotesPreview: document.getElementById('invNotesPreview'),
  invTotalVal: document.getElementById('invTotalVal'),
  invDiscountRow: document.getElementById('invDiscountRow'),
  invDiscountVal: document.getElementById('invDiscountVal'),
  invGrandTotalVal: document.getElementById('invGrandTotalVal'),
  invPaidRow: document.getElementById('invPaidRow'),
  invPaidVal: document.getElementById('invPaidVal'),
  invPaidDateBadge: document.getElementById('invPaidDateBadge'),
  invBalanceVal: document.getElementById('invBalanceVal'),
  invSigImg: document.getElementById('invSigImg'),
  invSigFallback: document.getElementById('invSigFallback'),

  // Settings Modal Elements
  settingsModal: document.getElementById('settingsModal'),
  settingsModalBody: document.getElementById('settingsModalBody'),
  btnCloseSettings: document.getElementById('btnCloseSettings'),
  btnCancelSettings: document.getElementById('btnCancelSettings'),
  btnSaveSettings: document.getElementById('btnSaveSettings'),
  tabBtnGeneralSettings: document.getElementById('tabBtnGeneralSettings'),
  tabBtnStandardsSettings: document.getElementById('tabBtnStandardsSettings'),
  settingsTabGeneral: document.getElementById('settingsTabGeneral'),
  settingsTabStandards: document.getElementById('settingsTabStandards'),
  standardsCountBadge: document.getElementById('standardsCountBadge'),
  standardEditorTitle: document.getElementById('standardEditorTitle'),
  presetAcademicType: document.getElementById('presetAcademicType'),
  presetStandardName: document.getElementById('presetStandardName'),
  presetSubjectsRows: document.getElementById('presetSubjectsRows'),
  btnAddPresetSubjectRow: document.getElementById('btnAddPresetSubjectRow'),
  btnCancelPresetEdit: document.getElementById('btnCancelPresetEdit'),
  btnSaveStandardPreset: document.getElementById('btnSaveStandardPreset'),
  btnSaveStandardPresetText: document.getElementById('btnSaveStandardPresetText'),
  savedStandardsList: document.getElementById('savedStandardsList'),
  noStandardsMsg: document.getElementById('noStandardsMsg'),
  settingInstituteName: document.getElementById('settingInstituteName'),
  settingTagline: document.getElementById('settingTagline'),
  settingContactInfo: document.getElementById('settingContactInfo'),
  settingInvoicePrefix: document.getElementById('settingInvoicePrefix'),
  settingNextInvoiceSeq: document.getElementById('settingNextInvoiceSeq'),
  settingCurrency: document.getElementById('settingCurrency'),
  logoDropzone: document.getElementById('logoDropzone'),
  logoFileInput: document.getElementById('logoFileInput'),
  logoPreviewImg: document.getElementById('logoPreviewImg'),
  logoDropContent: document.getElementById('logoDropContent'),
  btnRemoveLogo: document.getElementById('btnRemoveLogo'),
  sigDropzone: document.getElementById('sigDropzone'),
  sigFileInput: document.getElementById('sigFileInput'),
  sigPreviewImg: document.getElementById('sigPreviewImg'),
  sigDropContent: document.getElementById('sigDropContent'),
  btnRemoveSig: document.getElementById('btnRemoveSig'),

  // History Modal Elements
  historyModal: document.getElementById('historyModal'),
  btnCloseHistory: document.getElementById('btnCloseHistory'),
  btnCloseHistoryBtn: document.getElementById('btnCloseHistoryBtn'),
  historyTableBody: document.getElementById('historyTableBody'),
  noHistoryMsg: document.getElementById('noHistoryMsg'),
  btnClearHistory: document.getElementById('btnClearHistory'),

  // Notification Toast
  toast: document.getElementById('toast')
};

// Temporary storage for images while editing settings
let tempLogoBase64 = '';
let tempSigBase64 = '';

/* ==========================================================================
   INITIALIZATION & STORAGE
   ========================================================================== */

function init() {
  loadStoredSettings();
  loadStoredHistory();
  initDefaultFormValues();
  renderItemInputs();
  updateStandardSuggestionsList();
  renderDefaultSubjectsPicker();
  updateLivePreview();
  setupEventListeners();

  // Initialize Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function loadStoredSettings() {
  const saved = localStorage.getItem('tuition_invoice_settings');
  if (saved) {
    try {
      appSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch (e) {
      console.error('Error parsing saved settings', e);
    }
  } else {
    // Generate a default attractive signature placeholder SVG as initial signature if none exists
    createDefaultSignature();
  }
  if (!Array.isArray(appSettings.standardSubjects)) {
    appSettings.standardSubjects = [];
  }
  applySettingsToUI();
}

function createDefaultSignature() {
  // Elegant sample handwritten signature SVG data URL
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80" viewBox="0 0 200 80">
    <path d="M20,55 Q50,15 80,45 T140,35 Q160,20 180,60 M60,60 C90,20 110,75 140,50" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
  appSettings.signatureDataUrl = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function saveSettingsToStorage() {
  localStorage.setItem('tuition_invoice_settings', JSON.stringify(appSettings));
}

function loadStoredHistory() {
  const saved = localStorage.getItem('tuition_invoice_history');
  if (saved) {
    try {
      invoiceHistory = JSON.parse(saved);
    } catch (e) {
      invoiceHistory = [];
    }
  }
}

function saveHistoryToStorage() {
  localStorage.setItem('tuition_invoice_history', JSON.stringify(invoiceHistory));
}

function initDefaultFormValues() {
  // Set default today's date formatted for <input type="date"> (YYYY-MM-DD)
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  elements.invoiceDate.value = `${yyyy}-${mm}-${dd}`;

  // Next invoice number
  const prefix = appSettings.invoicePrefix || 'INV';
  const seq = appSettings.nextSeq || 1;
  elements.invoiceNumber.value = `${prefix}${seq}`;
  elements.displayInvoiceNumBadge.textContent = elements.invoiceNumber.value;

  // Reset input values to empty, using placeholders instead of hardcoded values
  elements.studentName.value = '';
  elements.studentContact.value = '';
  if (elements.academicType) elements.academicType.value = 'Class';
  if (elements.academicNumber) elements.academicNumber.value = '';
  elements.discountAmount.value = '';
  elements.paidAmount.value = '';
  elements.notesInput.value = '';
}

function applySettingsToUI() {
  elements.invInstituteName.textContent = appSettings.instituteName || 'Tuition Center';
  elements.invTagline.textContent = appSettings.tagline || '';
  elements.invTagline.style.display = appSettings.tagline ? 'block' : 'none';
  elements.invInstituteContact.textContent = appSettings.contactInfo || '';
  elements.invInstituteContact.style.display = appSettings.contactInfo ? 'block' : 'none';

  // Institute Logo
  if (appSettings.logoDataUrl) {
    elements.invLogoImg.src = appSettings.logoDataUrl;
    elements.invLogoImg.style.display = 'block';
    elements.invLogoFallback.style.display = 'none';
  } else {
    elements.invLogoImg.style.display = 'none';
    elements.invLogoFallback.style.display = 'flex';
  }

  // Signature
  if (appSettings.signatureDataUrl) {
    elements.invSigImg.src = appSettings.signatureDataUrl;
    elements.invSigImg.style.display = 'block';
    elements.invSigFallback.style.display = 'none';
  } else {
    elements.invSigImg.style.display = 'none';
    elements.invSigFallback.style.display = 'flex';
  }
}

/* ==========================================================================
   FORM & LIVE PREVIEW DATA BINDING
   ========================================================================== */

function renderItemInputs() {
  elements.itemsTableBody.innerHTML = '';

  currentItems.forEach((item, index) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="item-row-number">${index + 1}</td>
      <td>
        <input type="text" class="input-item-name" list="defaultSubjectNamesList" data-id="${item.id}" value="${escapeHtml(item.name || '')}" placeholder="Maths">
      </td>
      <td>
        <input type="number" class="input-item-rate" data-id="${item.id}" value="${item.rate !== undefined && item.rate !== null && item.rate !== '' ? item.rate : ''}" min="0" step="any" placeholder="1000">
      </td>
      <td style="text-align: center;">
        <button type="button" class="btn btn-icon-only btn-remove-item" data-id="${item.id}" title="Remove Item" ${currentItems.length <= 1 ? 'disabled style="opacity:0.3;"' : ''}>
          <i data-lucide="trash-2"></i>
        </button>
      </td>
    `;
    elements.itemsTableBody.appendChild(tr);
  });

  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Bind change listeners to table inputs
  elements.itemsTableBody.querySelectorAll('.input-item-name').forEach(input => {
    input.addEventListener('input', (e) => {
      const id = parseInt(e.target.dataset.id, 10);
      const itm = currentItems.find(i => i.id === id);
      if (itm) {
        itm.name = e.target.value;
        // Auto-fill price from matched standard's default subjects if rate is still empty
        if (itm.rate === '' || itm.rate === null || itm.rate === undefined) {
          const matchedSubj = findDefaultSubjectForCurrentStandard(itm.name);
          if (matchedSubj) {
            itm.rate = matchedSubj.price;
            const row = e.target.closest('tr');
            const rateInput = row ? row.querySelector('.input-item-rate') : null;
            if (rateInput) {
              rateInput.value = matchedSubj.price;
            }
          }
        }
      }
      renderDefaultSubjectsPicker();
      updateLivePreview();
    });
  });

  elements.itemsTableBody.querySelectorAll('.input-item-rate').forEach(input => {
    input.addEventListener('input', (e) => {
      const id = parseInt(e.target.dataset.id, 10);
      const itm = currentItems.find(i => i.id === id);
      if (itm) {
        itm.rate = e.target.value === '' ? '' : (parseFloat(e.target.value) || 0);
      }
      updateLivePreview();
    });
  });

  elements.itemsTableBody.querySelectorAll('.btn-remove-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id, 10);
      if (currentItems.length > 1) {
        currentItems = currentItems.filter(i => i.id !== id);
        renderItemInputs();
        renderDefaultSubjectsPicker();
        updateLivePreview();
      }
    });
  });
}

/* ==========================================================================
   STANDARD-WISE DEFAULT SUBJECTS LOGIC (INVOICE PICKER)
   ========================================================================== */

function normalizeStandardKey(academicType, standardText) {
  const type = (academicType || 'Class').trim().toLowerCase();
  let std = (standardText || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!std) return '';
  std = std.replace(/^(?:std\.?|standard|class|sem\.?|semester)(?=\s|\d)/i, '').trim();
  std = std.replace(/^(\d+)(?:st|nd|rd|th)\b/i, '$1');
  return `${type}::${std.trim()}`;
}

function findMatchingStandardPreset(academicType, standardText) {
  const targetKey = normalizeStandardKey(academicType, standardText);
  if (!targetKey) return null;
  const presets = Array.isArray(appSettings.standardSubjects) ? appSettings.standardSubjects : [];
  return presets.find(p => normalizeStandardKey(p.academicType, p.standard) === targetKey) || null;
}

function findDefaultSubjectForCurrentStandard(subjectName) {
  const cleanName = (subjectName || '').trim().toLowerCase();
  if (!cleanName) return null;
  const acadType = elements.academicType ? elements.academicType.value : 'Class';
  const acadNum = elements.academicNumber ? elements.academicNumber.value : '';
  const preset = findMatchingStandardPreset(acadType, acadNum);
  if (!preset || !Array.isArray(preset.subjects)) return null;
  return preset.subjects.find(s => (s.name || '').trim().toLowerCase() === cleanName) || null;
}

function isBlankLineItem(item) {
  return !(item.name || '').trim() && (item.rate === '' || item.rate === null || item.rate === undefined || parseFloat(item.rate) === 0);
}

function isSubjectInCurrentItems(subjectName) {
  const target = (subjectName || '').trim().toLowerCase();
  return currentItems.some(item => (item.name || '').trim().toLowerCase() === target);
}

function updateStandardSuggestionsList() {
  const acadType = elements.academicType ? elements.academicType.value : 'Class';
  const presets = (Array.isArray(appSettings.standardSubjects) ? appSettings.standardSubjects : [])
    .filter(p => (p.academicType || 'Class') === acadType);

  if (elements.standardSuggestionsList) {
    elements.standardSuggestionsList.innerHTML = '';
    presets.forEach(preset => {
      const option = document.createElement('option');
      option.value = preset.standard;
      elements.standardSuggestionsList.appendChild(option);
    });
  }
}

function renderDefaultSubjectsPicker() {
  if (!elements.defaultSubjectsPicker || !elements.defaultSubjectsChips) return;

  const acadType = elements.academicType ? elements.academicType.value : 'Class';
  const acadNum = elements.academicNumber ? elements.academicNumber.value : '';
  const preset = findMatchingStandardPreset(acadType, acadNum);

  // Update datalist for subject name autocomplete in line items
  if (elements.defaultSubjectNamesList) {
    elements.defaultSubjectNamesList.innerHTML = '';
    if (preset && Array.isArray(preset.subjects)) {
      preset.subjects.forEach(subj => {
        const option = document.createElement('option');
        option.value = subj.name;
        elements.defaultSubjectNamesList.appendChild(option);
      });
    }
  }

  if (!preset || !Array.isArray(preset.subjects) || preset.subjects.length === 0) {
    elements.defaultSubjectsPicker.style.display = 'none';
    elements.defaultSubjectsChips.innerHTML = '';
    return;
  }

  elements.defaultSubjectsPicker.style.display = 'block';
  if (elements.defaultSubjectsTitle) {
    elements.defaultSubjectsTitle.textContent = `Default subjects for ${preset.academicType} ${preset.standard}`;
  }

  elements.defaultSubjectsChips.innerHTML = '';
  let unaddedCount = 0;

  preset.subjects.forEach(subj => {
    const added = isSubjectInCurrentItems(subj.name);
    if (!added) unaddedCount++;

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `subject-chip${added ? ' selected' : ''}`;
    chip.title = added ? `Remove ${subj.name} from invoice` : `Add ${subj.name} (${formatCurrency(subj.price)})`;
    chip.innerHTML = `
      <i data-lucide="${added ? 'check' : 'plus'}"></i>
      <span>${escapeHtml(subj.name)}</span>
      <span class="chip-price">${escapeHtml(formatCurrency(subj.price))}</span>
    `;
    chip.addEventListener('click', () => {
      toggleDefaultSubjectItem(subj);
    });
    elements.defaultSubjectsChips.appendChild(chip);
  });

  if (elements.btnAddAllDefaultSubjects) {
    if (unaddedCount === 0) {
      elements.btnAddAllDefaultSubjects.disabled = true;
      elements.btnAddAllDefaultSubjects.innerHTML = '<i data-lucide="check-check"></i> All Added';
    } else {
      elements.btnAddAllDefaultSubjects.disabled = false;
      elements.btnAddAllDefaultSubjects.innerHTML = `<i data-lucide="check-check"></i> Add All (${unaddedCount})`;
    }
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function toggleDefaultSubjectItem(subj) {
  const targetName = (subj.name || '').trim().toLowerCase();
  const alreadyAdded = isSubjectInCurrentItems(subj.name);

  if (alreadyAdded) {
    currentItems = currentItems.filter(item => (item.name || '').trim().toLowerCase() !== targetName);
    if (currentItems.length === 0) {
      currentItems = [{ id: generateUniqueId(), name: '', rate: '' }];
    }
  } else {
    if (currentItems.length === 1 && isBlankLineItem(currentItems[0])) {
      currentItems[0] = { id: generateUniqueId(), name: subj.name, rate: subj.price };
    } else {
      currentItems.push({ id: generateUniqueId(), name: subj.name, rate: subj.price });
    }
  }

  renderItemInputs();
  renderDefaultSubjectsPicker();
  updateLivePreview();
}

function addAllDefaultSubjectsForCurrentStandard() {
  const acadType = elements.academicType ? elements.academicType.value : 'Class';
  const acadNum = elements.academicNumber ? elements.academicNumber.value : '';
  const preset = findMatchingStandardPreset(acadType, acadNum);
  if (!preset || !Array.isArray(preset.subjects)) return;

  let addedAny = false;
  preset.subjects.forEach(subj => {
    if (!isSubjectInCurrentItems(subj.name)) {
      if (currentItems.length === 1 && isBlankLineItem(currentItems[0])) {
        currentItems[0] = { id: generateUniqueId(), name: subj.name, rate: subj.price };
      } else {
        currentItems.push({ id: generateUniqueId(), name: subj.name, rate: subj.price });
      }
      addedAny = true;
    }
  });

  if (addedAny) {
    renderItemInputs();
    renderDefaultSubjectsPicker();
    updateLivePreview();
  }
}

function updateLivePreview() {
  const invNum = elements.invoiceNumber.value.trim() || 'INV-001';
  const invDateVal = elements.invoiceDate.value;
  const formattedDate = formatDateDisplay(invDateVal);
  const student = elements.studentName.value.trim() || 'Student Name';
  const contact = elements.studentContact.value.trim();
  const notes = elements.notesInput.value.trim();

  // Header meta
  elements.invDisplayNumber.textContent = invNum;
  elements.invDisplayDate.textContent = formattedDate;
  elements.displayInvoiceNumBadge.textContent = invNum;

  // Student info & Class/Semester meta
  elements.invStudentName.textContent = student;
  
  const acadType = elements.academicType ? elements.academicType.value : 'Class';
  const acadNum = elements.academicNumber ? elements.academicNumber.value.trim() : '';
  const acadText = acadNum ? `${acadType}: ${acadNum}` : '';

  const metaParts = [];
  if (acadText) metaParts.push(acadText);
  if (contact) metaParts.push(contact);

  if (metaParts.length > 0) {
    elements.invStudentMeta.textContent = metaParts.join(' | ');
    elements.invStudentMeta.style.display = 'block';
  } else {
    elements.invStudentMeta.textContent = '';
    elements.invStudentMeta.style.display = 'none';
  }

  // Notes
  if (notes) {
    elements.invNotesPreview.textContent = notes;
  } else {
    elements.invNotesPreview.textContent = 'Fees once paid are non-refundable. Please keep this invoice receipt for future reference.';
  }

  // Table rows in preview
  elements.invPreviewTableBody.innerHTML = '';
  let subtotal = 0;

  currentItems.forEach((item, idx) => {
    const fee = parseFloat(item.rate) || 0;
    subtotal += fee;

    const row = document.createElement('tr');
    row.innerHTML = `
      <td class="col-sr">${idx + 1}</td>
      <td class="col-product">${escapeHtml(item.name || 'Subject')}</td>
      <td class="col-amount">${formatNumberWithCommas(fee)}</td>
    `;
    elements.invPreviewTableBody.appendChild(row);
  });

  // Calculations
  const discount = Math.max(0, parseFloat(elements.discountAmount.value) || 0);
  const grandTotal = Math.max(0, subtotal - discount);
  const paid = Math.max(0, parseFloat(elements.paidAmount.value) || 0);
  const balance = grandTotal - paid;

  // Update Form Summary
  elements.formSubtotal.textContent = formatCurrency(subtotal);
  elements.formGrandTotal.textContent = formatCurrency(grandTotal);
  elements.formBalance.textContent = formatCurrency(balance);

  // Update Live Sheet Summary
  elements.invTotalVal.textContent = formatCurrency(subtotal);

  if (discount > 0) {
    elements.invDiscountRow.style.display = '';
    elements.invDiscountVal.textContent = formatCurrency(discount);
  } else {
    elements.invDiscountRow.style.display = 'none';
  }

  elements.invGrandTotalVal.textContent = formatCurrency(grandTotal);

  if (paid > 0) {
    elements.invPaidRow.style.display = '';
    elements.invPaidVal.textContent = formatCurrency(paid);
    const mode = elements.paymentMode ? elements.paymentMode.value : 'Cash';
    elements.invPaidDateBadge.textContent = `(${mode} | ${formattedDate})`;
  } else {
    elements.invPaidRow.style.display = 'none';
  }

  elements.invBalanceVal.textContent = formatCurrency(balance);
}

/* ==========================================================================
   FORM VALIDATION & NOTIFICATION
   ========================================================================== */

function validateInvoiceForm() {
  const student = elements.studentName ? elements.studentName.value.trim() : '';
  if (!student) {
    showToast('⚠️ Please enter student name', 'error', 3000);
    if (elements.studentName) elements.studentName.focus();
    return false;
  }

  const acadNum = elements.academicNumber ? elements.academicNumber.value.trim() : '';
  const acadType = elements.academicType ? elements.academicType.value : 'Class';
  if (!acadNum) {
    const typeLabel = acadType === 'Class' ? 'class / standard number' : 'college semester number';
    showToast(`⚠️ Please enter ${typeLabel}`, 'error', 3000);
    if (elements.academicNumber) elements.academicNumber.focus();
    return false;
  }

  // Verify that at least 1 valid subject/course with course name and fee > 0 is added
  const validItems = currentItems.filter(item => {
    const name = (item.name || '').trim();
    const fee = parseFloat(item.rate);
    return name.length > 0 && !isNaN(fee) && fee > 0;
  });

  if (validItems.length === 0) {
    showToast('⚠️ Please add at least 1 course name and fees', 'error', 3000);
    const firstRateInput = elements.itemsTableBody.querySelector('.input-item-name');
    if (firstRateInput) firstRateInput.focus();
    return false;
  }

  // Prevent duplicate subject names in the same invoice
  const seenSubjects = new Set();
  const nameInputs = elements.itemsTableBody ? elements.itemsTableBody.querySelectorAll('.input-item-name') : [];
  for (let i = 0; i < currentItems.length; i++) {
    const name = (currentItems[i].name || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seenSubjects.has(key)) {
      showToast(`⚠️ Duplicate subject "${name}"! Please remove or rename the duplicate entry.`, 'error', 3500);
      if (nameInputs[i]) nameInputs[i].focus();
      return false;
    }
    seenSubjects.add(key);
  }

  return true;
}

/* ==========================================================================
   AUTO-INCREMENT & SAVE LOGIC
   ========================================================================== */

function saveInvoiceRecord(autoIncrement = true) {
  if (!validateInvoiceForm()) {
    return false;
  }

  const invNumber = elements.invoiceNumber.value.trim() || 'INV-001';
  const invDate = elements.invoiceDate.value;
  const student = elements.studentName.value.trim() || 'Student Name';
  const contact = elements.studentContact.value.trim();

  let subtotal = 0;
  currentItems.forEach(i => subtotal += (parseFloat(i.rate) || 0));
  const discount = parseFloat(elements.discountAmount.value) || 0;
  const grandTotal = Math.max(0, subtotal - discount);
  const paid = parseFloat(elements.paidAmount.value) || 0;
  const balance = grandTotal - paid;

  const invoiceRecord = {
    id: Date.now(),
    invoiceNumber: invNumber,
    date: invDate,
    studentName: student,
    studentContact: contact,
    academicType: elements.academicType ? elements.academicType.value : 'Class',
    academicNumber: elements.academicNumber ? elements.academicNumber.value.trim() : '',
    items: JSON.parse(JSON.stringify(currentItems)),
    notes: elements.notesInput.value,
    subtotal: subtotal,
    discount: discount,
    grandTotal: grandTotal,
    paid: paid,
    paymentMode: elements.paymentMode ? elements.paymentMode.value : 'Cash',
    balance: balance,
    createdAt: new Date().toISOString()
  };

  // Add or update in history
  const existingIdx = invoiceHistory.findIndex(i => i.invoiceNumber === invNumber);
  if (existingIdx >= 0) {
    invoiceHistory[existingIdx] = invoiceRecord;
  } else {
    invoiceHistory.unshift(invoiceRecord);
  }
  saveHistoryToStorage();

  showToast(`Invoice ${invNumber} saved!`);

  if (autoIncrement) {
    incrementInvoiceNumber();
  }
}

function incrementInvoiceNumber() {
  const currentNumStr = elements.invoiceNumber.value.trim();
  // Extract trailing digits
  const match = currentNumStr.match(/(.*?)(\d+)$/);
  if (match) {
    const prefix = match[1];
    const seq = parseInt(match[2], 10) + 1;
    const padding = match[2].length;
    const newSeqStr = String(seq).padStart(padding, '0');
    const nextInvoiceNum = `${prefix}${newSeqStr}`;
    elements.invoiceNumber.value = nextInvoiceNum;
    appSettings.nextSeq = seq;
    saveSettingsToStorage();
  } else {
    // Fallback if no trailing number
    appSettings.nextSeq = (appSettings.nextSeq || 1) + 1;
    elements.invoiceNumber.value = `${appSettings.invoicePrefix || 'INV'}${appSettings.nextSeq}`;
    saveSettingsToStorage();
  }
  updateLivePreview();
}

/* ==========================================================================
   PDF GENERATION & EXPORT
   ========================================================================== */

async function generateAndDownloadPdf() {
  if (!validateInvoiceForm()) {
    return;
  }

  const invNumber = elements.invoiceNumber.value.trim() || 'Invoice';
  const student = elements.studentName.value.trim() || 'Student';
  const cleanStudentName = student.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${invNumber}_${cleanStudentName}.pdf`;

  // Provide immediate UI feedback
  showToast('Generating PDF, please wait...', 'info', 2500);

  // Configure html2pdf with strict 1-page bounds & pristine rendering
  const opt = {
    margin: [0, 0, 0, 0], // Exact zero margin so custom banner fills the top
    filename: filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2, // 2x DPI for crisp text and logos
      useCORS: true,
      logging: false,
      letterRendering: true,
      scrollY: 0
    },
    jsPDF: {
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait'
    },
    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
  };

  try {
    const element = elements.invoicePaper;
    await html2pdf().set(opt).from(element).save();
    showToast(`PDF generated & saved! Invoice incremented.`, 'success', 3000);

    // Save invoice to history and auto-increment invoice number for the next bill
    saveInvoiceRecord(true);
  } catch (err) {
    console.error('PDF export error:', err);
    // Fallback to native print if html2pdf encounters an issue
    showToast('Direct download started. Opening print dialog...', 'info', 3000);
    window.print();
    saveInvoiceRecord(true);
  }
}

/* ==========================================================================
   EVENT LISTENERS SETUP
   ========================================================================== */

function setupEventListeners() {
  // Input fields instant update
  ['invoiceNumber', 'invoiceDate', 'studentName', 'studentContact', 'academicNumber', 'notesInput', 'discountAmount', 'paidAmount'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        if (id === 'academicNumber') {
          renderDefaultSubjectsPicker();
        }
        updateLivePreview();
      });
    }
  });

  if (elements.paymentMode) {
    elements.paymentMode.addEventListener('change', updateLivePreview);
  }

  // Academic level toggle (Class vs Semester)
  if (elements.academicType) {
    elements.academicType.addEventListener('change', () => {
      const type = elements.academicType.value;
      if (elements.academicNumberLabel) {
        elements.academicNumberLabel.textContent = type === 'Class' ? 'Class / Standard Number' : 'College Semester Number';
      }
      if (elements.academicNumber) {
        elements.academicNumber.placeholder = type === 'Class' ? 'e.g. 9th, 10th or 12th' : 'e.g. Sem 3, Sem 5 or 6';
      }
      updateStandardSuggestionsList();
      renderDefaultSubjectsPicker();
      updateLivePreview();
    });
  }

  // Add All Default Subjects Button
  if (elements.btnAddAllDefaultSubjects) {
    elements.btnAddAllDefaultSubjects.addEventListener('click', addAllDefaultSubjectsForCurrentStandard);
  }

  // Add Item Button
  elements.btnAddItem.addEventListener('click', () => {
    const newId = generateUniqueId();
    currentItems.push({ id: newId, name: '', rate: '' });
    renderItemInputs();
    updateLivePreview();
    // Auto-focus new line input
    const inputs = elements.itemsTableBody.querySelectorAll('.input-item-name');
    if (inputs.length > 0) {
      inputs[inputs.length - 1].focus();
    }
  });

  // Save invoice button
  elements.btnSaveInvoice.addEventListener('click', () => {
    saveInvoiceRecord(true);
  });

  // Reset form button
  elements.btnResetForm.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset current invoice fields?')) {
      initDefaultFormValues();
      if (elements.academicNumberLabel) {
        elements.academicNumberLabel.textContent = 'Class / Standard Number';
      }
      if (elements.academicNumber) {
        elements.academicNumber.placeholder = 'e.g. 9th, 10th or 12th';
      }
      currentItems = [{ id: generateUniqueId(), name: '', rate: '' }];
      renderItemInputs();
      updateStandardSuggestionsList();
      renderDefaultSubjectsPicker();
      updateLivePreview();
    }
  });

  // PDF Download buttons
  elements.btnGeneratePdf.addEventListener('click', generateAndDownloadPdf);
  elements.btnDownloadPdfBottom.addEventListener('click', generateAndDownloadPdf);

  // Direct Print Button
  elements.btnPrintDirect.addEventListener('click', () => {
    window.print();
  });

  // Zoom / Fit Toggle
  let isFitZoom = false;
  elements.btnZoomToggle.addEventListener('click', () => {
    isFitZoom = !isFitZoom;
    if (isFitZoom) {
      elements.invoicePaper.style.transform = 'scale(0.85)';
      elements.invoicePaper.style.transformOrigin = 'top center';
      elements.btnZoomToggle.innerHTML = '<i data-lucide="minimize-2"></i> 100%';
    } else {
      elements.invoicePaper.style.transform = 'none';
      elements.btnZoomToggle.innerHTML = '<i data-lucide="maximize-2"></i> Fit';
    }
    if (window.lucide) window.lucide.createIcons();
  });

  // Settings Modal Open/Close & Tabs
  elements.btnSettingsToggle.addEventListener('click', openSettingsModal);
  elements.btnCloseSettings.addEventListener('click', closeSettingsModal);
  elements.btnCancelSettings.addEventListener('click', closeSettingsModal);
  elements.btnSaveSettings.addEventListener('click', saveSettingsFromModal);

  if (elements.tabBtnGeneralSettings) {
    elements.tabBtnGeneralSettings.addEventListener('click', () => switchSettingsTab('general'));
  }
  if (elements.tabBtnStandardsSettings) {
    elements.tabBtnStandardsSettings.addEventListener('click', () => switchSettingsTab('standards'));
  }
  if (elements.btnAddPresetSubjectRow) {
    elements.btnAddPresetSubjectRow.addEventListener('click', () => {
      draftPresetSubjects.push({ id: generateUniqueId(), name: '', price: '' });
      renderPresetSubjectRows();
      const inputs = elements.presetSubjectsRows.querySelectorAll('.preset-subj-name');
      if (inputs.length > 0) inputs[inputs.length - 1].focus();
    });
  }
  if (elements.btnSaveStandardPreset) {
    elements.btnSaveStandardPreset.addEventListener('click', () => {
      saveStandardPresetFromForm(false);
    });
  }
  if (elements.btnCancelPresetEdit) {
    elements.btnCancelPresetEdit.addEventListener('click', resetPresetEditorForm);
  }
  if (elements.settingCurrency) {
    elements.settingCurrency.addEventListener('change', renderSavedStandardsList);
  }

  // Logo dropzone & file picker
  setupUploadZone(
    elements.logoDropzone,
    elements.logoFileInput,
    elements.logoPreviewImg,
    elements.logoDropContent,
    elements.btnRemoveLogo,
    (base64) => { tempLogoBase64 = base64; },
    () => { tempLogoBase64 = ''; }
  );

  // Signature dropzone & file picker
  setupUploadZone(
    elements.sigDropzone,
    elements.sigFileInput,
    elements.sigPreviewImg,
    elements.sigDropContent,
    elements.btnRemoveSig,
    (base64) => { tempSigBase64 = base64; },
    () => { tempSigBase64 = ''; }
  );

  // History Modal Open/Close
  elements.btnHistoryToggle.addEventListener('click', openHistoryModal);
  elements.btnCloseHistory.addEventListener('click', closeHistoryModal);
  elements.btnCloseHistoryBtn.addEventListener('click', closeHistoryModal);
  elements.btnClearHistory.addEventListener('click', clearAllHistory);

  // Close modals on clicking overlay background
  elements.settingsModal.addEventListener('click', (e) => {
    if (e.target === elements.settingsModal) closeSettingsModal();
  });
  elements.historyModal.addEventListener('click', (e) => {
    if (e.target === elements.historyModal) closeHistoryModal();
  });
}

/* ==========================================================================
   SETTINGS MODAL LOGIC & IMAGE UPLOAD
   ========================================================================== */

function switchSettingsTab(tabName) {
  const isGeneral = tabName !== 'standards';
  if (elements.tabBtnGeneralSettings) elements.tabBtnGeneralSettings.classList.toggle('active', isGeneral);
  if (elements.tabBtnStandardsSettings) elements.tabBtnStandardsSettings.classList.toggle('active', !isGeneral);
  if (elements.settingsTabGeneral) elements.settingsTabGeneral.classList.toggle('active', isGeneral);
  if (elements.settingsTabStandards) elements.settingsTabStandards.classList.toggle('active', !isGeneral);
}

function resetPresetEditorForm() {
  editingPresetId = null;
  if (elements.presetAcademicType) elements.presetAcademicType.value = 'Class';
  if (elements.presetStandardName) elements.presetStandardName.value = '';
  if (elements.standardEditorTitle) elements.standardEditorTitle.textContent = 'Add Standard Default Subjects';
  if (elements.btnSaveStandardPresetText) elements.btnSaveStandardPresetText.textContent = 'Save Standard Subjects';
  if (elements.btnCancelPresetEdit) elements.btnCancelPresetEdit.style.display = 'none';

  draftPresetSubjects = [
    { id: generateUniqueId(), name: '', price: '' },
    { id: generateUniqueId(), name: '', price: '' }
  ];
  renderPresetSubjectRows();
}

function renderPresetSubjectRows() {
  if (!elements.presetSubjectsRows) return;
  elements.presetSubjectsRows.innerHTML = '';

  draftPresetSubjects.forEach(subj => {
    const row = document.createElement('div');
    row.className = 'preset-subject-row';
    row.innerHTML = `
      <input type="text" class="preset-subj-name" data-id="${subj.id}" value="${escapeHtml(subj.name || '')}" placeholder="Subject name (e.g. Maths)">
      <input type="number" class="preset-subj-price" data-id="${subj.id}" value="${subj.price !== '' && subj.price !== null && subj.price !== undefined ? subj.price : ''}" min="0" step="any" placeholder="Fees">
      <button type="button" class="btn btn-icon-only btn-remove-preset-subj" data-id="${subj.id}" title="Remove subject" ${draftPresetSubjects.length <= 1 ? 'disabled style="opacity:0.3;"' : ''}>
        <i data-lucide="trash-2"></i>
      </button>
    `;
    elements.presetSubjectsRows.appendChild(row);
  });

  elements.presetSubjectsRows.querySelectorAll('.preset-subj-name').forEach(input => {
    input.addEventListener('input', (e) => {
      const id = parseInt(e.target.dataset.id, 10);
      const item = draftPresetSubjects.find(s => s.id === id);
      if (item) item.name = e.target.value;
    });
  });

  elements.presetSubjectsRows.querySelectorAll('.preset-subj-price').forEach(input => {
    input.addEventListener('input', (e) => {
      const id = parseInt(e.target.dataset.id, 10);
      const item = draftPresetSubjects.find(s => s.id === id);
      if (item) item.price = e.target.value === '' ? '' : (parseFloat(e.target.value) || 0);
    });
  });

  elements.presetSubjectsRows.querySelectorAll('.btn-remove-preset-subj').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id, 10);
      if (draftPresetSubjects.length > 1) {
        draftPresetSubjects = draftPresetSubjects.filter(s => s.id !== id);
        renderPresetSubjectRows();
      }
    });
  });

  if (window.lucide) window.lucide.createIcons();
}

function saveStandardPresetFromForm(silentIfEmpty = false) {
  const academicType = elements.presetAcademicType ? elements.presetAcademicType.value : 'Class';
  const standardName = elements.presetStandardName ? elements.presetStandardName.value.trim() : '';

  const nonEmptyRows = draftPresetSubjects.filter(s =>
    (s.name || '').trim() !== '' || (s.price !== '' && s.price !== null && s.price !== undefined)
  );

  if (silentIfEmpty && !standardName && nonEmptyRows.length === 0) {
    return true;
  }

  if (!standardName) {
    showToast('⚠️ Please enter a Standard / Semester name (e.g. 10th)', 'error', 3000);
    switchSettingsTab('standards');
    if (elements.presetStandardName) elements.presetStandardName.focus();
    return false;
  }

  const validSubjects = [];
  const seenSubjectNames = new Set();
  const presetNameInputs = elements.presetSubjectsRows
    ? elements.presetSubjectsRows.querySelectorAll('.preset-subj-name')
    : [];

  for (let i = 0; i < draftPresetSubjects.length; i++) {
    const row = draftPresetSubjects[i];
    const hasName = (row.name || '').trim() !== '';
    const hasPrice = row.price !== '' && row.price !== null && row.price !== undefined;
    if (!hasName && !hasPrice) continue;

    const name = (row.name || '').trim();
    const price = parseFloat(row.price);
    if (!name) {
      showToast('⚠️ Please enter a subject name for all filled rows', 'error', 3000);
      switchSettingsTab('standards');
      if (presetNameInputs[i]) presetNameInputs[i].focus();
      return false;
    }
    if (isNaN(price) || price < 0) {
      showToast(`⚠️ Please enter a valid fee for "${name}"`, 'error', 3000);
      switchSettingsTab('standards');
      return false;
    }

    const lowerName = name.toLowerCase();
    if (seenSubjectNames.has(lowerName)) {
      showToast(`⚠️ Duplicate subject "${name}"! Each subject can only be added once.`, 'error', 3500);
      switchSettingsTab('standards');
      if (presetNameInputs[i]) presetNameInputs[i].focus();
      return false;
    }
    seenSubjectNames.add(lowerName);
    validSubjects.push({ id: row.id || generateUniqueId(), name, price });
  }

  if (validSubjects.length === 0) {
    showToast('⚠️ Please add at least 1 subject and its fee', 'error', 3000);
    switchSettingsTab('standards');
    return false;
  }

  if (!Array.isArray(appSettings.standardSubjects)) {
    appSettings.standardSubjects = [];
  }

  const targetKey = normalizeStandardKey(academicType, standardName);
  const existingConflict = appSettings.standardSubjects.find(
    p => p.id !== editingPresetId && normalizeStandardKey(p.academicType, p.standard) === targetKey
  );

  // Warn before saving if trying to save a subject name that already exists for this standard
  if (existingConflict) {
    const existingNames = new Set(
      (existingConflict.subjects || []).map(s => (s.name || '').trim().toLowerCase())
    );
    const duplicateSubjects = validSubjects.filter(s => existingNames.has(s.name.toLowerCase()));
    if (duplicateSubjects.length > 0) {
      const dupList = duplicateSubjects.map(s => `"${s.name}"`).join(', ');
      showToast(
        `⚠️ Subject ${dupList} already saved for ${existingConflict.academicType} ${existingConflict.standard}. Use Edit to update it.`,
        'error',
        4000
      );
      switchSettingsTab('standards');
      return false;
    }
  }

  let toastMsg = `Saved default subjects for ${academicType} ${standardName}!`;

  if (editingPresetId !== null) {
    const editIdx = appSettings.standardSubjects.findIndex(p => p.id === editingPresetId);
    if (editIdx >= 0) {
      if (existingConflict) {
        // Merge non-duplicate subjects into existing conflict and remove the old edited record
        existingConflict.standard = standardName;
        existingConflict.subjects = [...(existingConflict.subjects || []), ...validSubjects];
        appSettings.standardSubjects = appSettings.standardSubjects.filter(p => p.id !== editingPresetId);
      } else {
        appSettings.standardSubjects[editIdx] = {
          id: editingPresetId,
          academicType,
          standard: standardName,
          subjects: validSubjects
        };
      }
      toastMsg = `Updated default subjects for ${academicType} ${standardName}!`;
    }
  } else if (existingConflict) {
    // Append new non-duplicate subjects into existing standard preset
    validSubjects.forEach(newSubj => {
      existingConflict.subjects.push(newSubj);
    });
    existingConflict.standard = standardName;
    toastMsg = `Added subjects to ${academicType} ${standardName}!`;
  } else {
    appSettings.standardSubjects.push({
      id: generateUniqueId(),
      academicType,
      standard: standardName,
      subjects: validSubjects
    });
  }

  saveSettingsToStorage();
  renderSavedStandardsList();
  updateStandardSuggestionsList();
  renderDefaultSubjectsPicker();
  resetPresetEditorForm();
  showToast(toastMsg, 'success', 2500);
  return true;
}

function renderSavedStandardsList() {
  const list = Array.isArray(appSettings.standardSubjects) ? appSettings.standardSubjects : [];
  if (elements.standardsCountBadge) {
    elements.standardsCountBadge.textContent = list.length;
  }
  if (!elements.savedStandardsList || !elements.noStandardsMsg) return;

  elements.savedStandardsList.innerHTML = '';
  if (list.length === 0) {
    elements.noStandardsMsg.style.display = 'block';
    return;
  }
  elements.noStandardsMsg.style.display = 'none';

  const previewCurrency = elements.settingCurrency ? elements.settingCurrency.value : (appSettings.currency || '₹');

  list.forEach(preset => {
    const card = document.createElement('div');
    card.className = 'saved-standard-card';

    const tagsHtml = (preset.subjects || []).map(s => `
      <span class="saved-subject-tag">
        ${escapeHtml(s.name)}
        <strong>${escapeHtml(previewCurrency)} ${formatNumberWithCommas(s.price)}</strong>
      </span>
    `).join('');

    card.innerHTML = `
      <div class="saved-standard-header">
        <div class="saved-standard-meta">
          <span class="standard-type-badge">${escapeHtml(preset.academicType)}</span>
          <span class="saved-standard-name">${escapeHtml(preset.standard)}</span>
          <span class="saved-standard-count">(${(preset.subjects || []).length} subject${(preset.subjects || []).length === 1 ? '' : 's'})</span>
        </div>
        <div class="saved-standard-actions">
          <button type="button" class="btn btn-sm btn-outline btn-edit-preset" data-id="${preset.id}">
            <i data-lucide="pencil"></i> Edit
          </button>
          <button type="button" class="btn btn-sm btn-outline text-danger btn-delete-preset" data-id="${preset.id}">
            <i data-lucide="trash-2"></i> Delete
          </button>
        </div>
      </div>
      <div class="saved-standard-tags">${tagsHtml}</div>
    `;
    elements.savedStandardsList.appendChild(card);
  });

  elements.savedStandardsList.querySelectorAll('.btn-edit-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      editStandardPreset(parseInt(btn.dataset.id, 10));
    });
  });

  elements.savedStandardsList.querySelectorAll('.btn-delete-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      deleteStandardPreset(parseInt(btn.dataset.id, 10));
    });
  });

  if (window.lucide) window.lucide.createIcons();
}

function editStandardPreset(id) {
  const preset = (appSettings.standardSubjects || []).find(p => p.id === id);
  if (!preset) return;

  editingPresetId = preset.id;
  if (elements.presetAcademicType) elements.presetAcademicType.value = preset.academicType || 'Class';
  if (elements.presetStandardName) elements.presetStandardName.value = preset.standard || '';
  if (elements.standardEditorTitle) elements.standardEditorTitle.textContent = `Edit ${preset.academicType} ${preset.standard}`;
  if (elements.btnSaveStandardPresetText) elements.btnSaveStandardPresetText.textContent = 'Update Standard Subjects';
  if (elements.btnCancelPresetEdit) elements.btnCancelPresetEdit.style.display = 'inline-flex';

  draftPresetSubjects = (preset.subjects || []).map(s => ({
    id: generateUniqueId(),
    name: s.name,
    price: s.price
  }));
  if (draftPresetSubjects.length === 0) {
    draftPresetSubjects.push({ id: generateUniqueId(), name: '', price: '' });
  }
  renderPresetSubjectRows();

  if (elements.settingsModalBody) {
    elements.settingsModalBody.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function deleteStandardPreset(id) {
  const preset = (appSettings.standardSubjects || []).find(p => p.id === id);
  if (!preset) return;
  if (!confirm(`Delete default subjects for ${preset.academicType} ${preset.standard}?`)) {
    return;
  }
  appSettings.standardSubjects = (appSettings.standardSubjects || []).filter(p => p.id !== id);
  if (editingPresetId === id) {
    resetPresetEditorForm();
  }
  saveSettingsToStorage();
  renderSavedStandardsList();
  updateStandardSuggestionsList();
  renderDefaultSubjectsPicker();
  showToast(`Deleted ${preset.academicType} ${preset.standard} preset.`);
}

function openSettingsModal() {
  elements.settingInstituteName.value = appSettings.instituteName || '';
  elements.settingTagline.value = appSettings.tagline || '';
  elements.settingContactInfo.value = appSettings.contactInfo || '';
  elements.settingInvoicePrefix.value = appSettings.invoicePrefix || 'INV';
  elements.settingNextInvoiceSeq.value = appSettings.nextSeq !== undefined ? appSettings.nextSeq : 1;
  elements.settingCurrency.value = appSettings.currency || '₹';

  tempLogoBase64 = appSettings.logoDataUrl || '';
  tempSigBase64 = appSettings.signatureDataUrl || '';

  // Setup initial preview for logo
  if (tempLogoBase64) {
    elements.logoPreviewImg.src = tempLogoBase64;
    elements.logoPreviewImg.style.display = 'block';
    elements.logoDropContent.style.display = 'none';
    elements.btnRemoveLogo.style.display = 'inline-flex';
  } else {
    elements.logoPreviewImg.style.display = 'none';
    elements.logoDropContent.style.display = 'flex';
    elements.btnRemoveLogo.style.display = 'none';
  }

  // Setup initial preview for signature
  if (tempSigBase64) {
    elements.sigPreviewImg.src = tempSigBase64;
    elements.sigPreviewImg.style.display = 'block';
    elements.sigDropContent.style.display = 'none';
    elements.btnRemoveSig.style.display = 'inline-flex';
  } else {
    elements.sigPreviewImg.style.display = 'none';
    elements.sigDropContent.style.display = 'flex';
    elements.btnRemoveSig.style.display = 'none';
  }

  switchSettingsTab('general');
  resetPresetEditorForm();
  renderSavedStandardsList();

  elements.settingsModal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();
}

function closeSettingsModal() {
  elements.settingsModal.classList.remove('active');
}

function saveSettingsFromModal() {
  const instName = elements.settingInstituteName.value.trim();
  if (!instName) {
    switchSettingsTab('general');
    alert('Please enter your Institute / Tuition Name.');
    elements.settingInstituteName.focus();
    return;
  }

  // Commit any pending draft in the standard preset form if the user typed one
  if (!saveStandardPresetFromForm(true)) {
    return;
  }

  appSettings.instituteName = instName;
  appSettings.tagline = elements.settingTagline.value.trim();
  appSettings.contactInfo = elements.settingContactInfo.value.trim();
  appSettings.invoicePrefix = elements.settingInvoicePrefix.value.trim() || 'INV';
  appSettings.nextSeq = parseInt(elements.settingNextInvoiceSeq.value, 10) || 1;
  appSettings.currency = elements.settingCurrency.value || '₹';
  appSettings.logoDataUrl = tempLogoBase64;
  appSettings.signatureDataUrl = tempSigBase64;

  saveSettingsToStorage();
  applySettingsToUI();
  updateStandardSuggestionsList();
  renderDefaultSubjectsPicker();
  updateLivePreview();
  closeSettingsModal();
  showToast('Settings saved successfully!');
}

function setupUploadZone(zone, fileInput, previewImg, dropContent, removeBtn, onDataReady, onRemove) {
  zone.addEventListener('click', () => fileInput.click());

  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });

  zone.addEventListener('dragleave', () => {
    zone.classList.remove('dragover');
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
      handleFile(fileInput.files[0]);
    }
  });

  removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.value = '';
    previewImg.src = '';
    previewImg.style.display = 'none';
    dropContent.style.display = 'flex';
    removeBtn.style.display = 'none';
    onRemove();
  });

  function handleFile(file) {
    // Verify file type
    if (!file.type.match('image.*')) {
      alert('Please upload an image file (PNG, JPG, or JPEG)');
      return;
    }
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const dataUrl = uploadEvent.target.result;
      previewImg.src = dataUrl;
      previewImg.style.display = 'block';
      dropContent.style.display = 'none';
      removeBtn.style.display = 'inline-flex';
      onDataReady(dataUrl);
    };
    reader.readAsDataURL(file);
  }
}

/* ==========================================================================
   INVOICE HISTORY MODAL
   ========================================================================== */

function openHistoryModal() {
  renderHistoryTable();
  elements.historyModal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();
}

function closeHistoryModal() {
  elements.historyModal.classList.remove('active');
}

function renderHistoryTable() {
  elements.historyTableBody.innerHTML = '';
  if (invoiceHistory.length === 0) {
    elements.noHistoryMsg.style.display = 'block';
    return;
  }
  elements.noHistoryMsg.style.display = 'none';

  invoiceHistory.forEach(inv => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHtml(inv.invoiceNumber)}</strong></td>
      <td>${formatDateDisplay(inv.date)}</td>
      <td>${escapeHtml(inv.studentName)}</td>
      <td><strong>${formatCurrency(inv.grandTotal)}</strong></td>
      <td style="color:${inv.balance > 0 ? '#b91c1c' : '#15803d'}; font-weight:700;">
        ${formatCurrency(inv.balance)}
      </td>
      <td>
        <button class="btn btn-sm btn-outline btn-load-inv" data-id="${inv.id}" title="Load this invoice to editor">
          <i data-lucide="folder-open"></i> Load
        </button>
      </td>
    `;
    elements.historyTableBody.appendChild(tr);
  });

  elements.historyTableBody.querySelectorAll('.btn-load-inv').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      loadInvoiceIntoEditor(id);
      closeHistoryModal();
    });
  });
}

function loadInvoiceIntoEditor(id) {
  const inv = invoiceHistory.find(i => i.id === id);
  if (!inv) return;

  elements.invoiceNumber.value = inv.invoiceNumber;
  elements.invoiceDate.value = inv.date;
  elements.studentName.value = inv.studentName;
  elements.studentContact.value = inv.studentContact || '';
  if (elements.academicType) {
    elements.academicType.value = inv.academicType || 'Class';
    if (elements.academicNumberLabel) {
      elements.academicNumberLabel.textContent = elements.academicType.value === 'Class' ? 'Class / Standard Number' : 'College Semester Number';
    }
  }
  if (elements.academicNumber) {
    elements.academicNumber.value = inv.academicNumber || '';
  }
  elements.notesInput.value = inv.notes || '';
  elements.discountAmount.value = inv.discount || '';
  elements.paidAmount.value = inv.paid || '';
  if (elements.paymentMode) {
    elements.paymentMode.value = inv.paymentMode || 'Cash';
  }

  if (Array.isArray(inv.items) && inv.items.length > 0) {
    currentItems = JSON.parse(JSON.stringify(inv.items));
  } else {
    currentItems = [{ id: generateUniqueId(), name: '', rate: inv.grandTotal || '' }];
  }

  renderItemInputs();
  updateStandardSuggestionsList();
  renderDefaultSubjectsPicker();
  updateLivePreview();
  showToast(`Loaded invoice ${inv.invoiceNumber}`);
}

function clearAllHistory() {
  if (confirm('Are you sure you want to clear all invoice history? This cannot be undone.')) {
    invoiceHistory = [];
    saveHistoryToStorage();
    renderHistoryTable();
    showToast('Invoice history cleared.');
  }
}

/* ==========================================================================
   UTILITY HELPERS
   ========================================================================== */

function formatNumberWithCommas(val) {
  const num = parseFloat(val) || 0;
  return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatCurrency(val) {
  const sym = appSettings.currency || '₹';
  return `${sym} ${formatNumberWithCommas(val)}`;
}

function formatQty(val) {
  const num = parseFloat(val) || 0;
  return num.toFixed(2);
}

function formatDateDisplay(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    // DD-MM-YYYY as displayed in the user screenshot "07-05-2026"
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

let toastTimer = null;

function showToast(message, type = 'info', duration = 3000) {
  if (!elements.toast) return;

  if (toastTimer) {
    clearTimeout(toastTimer);
  }

  elements.toast.textContent = message;
  elements.toast.classList.remove('toast-error', 'toast-success');

  if (type === 'error') {
    elements.toast.classList.add('toast-error');
  } else if (type === 'success') {
    elements.toast.classList.add('toast-success');
  }

  elements.toast.classList.add('show');

  toastTimer = setTimeout(() => {
    elements.toast.classList.remove('show');
  }, duration);
}

// Kick off when DOM is ready
document.addEventListener('DOMContentLoaded', init);
