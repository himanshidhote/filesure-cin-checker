/**
 * FileSure CIN & LLPIN Format Checker
 * Stage 3 UI Controller
 *
 * Connects:
 * - Stage 1 UI controls (navigation, mode selector, sample buttons, clear/reset)
 * - Stage 2 structural validation (window.FileSureValidation)
 * - Stage 3 CIN decoding & results card (window.FileSureDecoder)
 *
 * Never displays a decoded/success card when structural validation fails.
 * Never claims official MCA verification.
 */
(function () {
  'use strict';

  const MODE_CONFIG = {
    CIN: {
      label: 'Corporate Identification Number (CIN)',
      placeholder: 'e.g., U74140DL2020PTC123456',
      hint: '21 alphanumeric characters with no spaces or symbols: [L/U][5 digits][2 letters][4 digits][3 letters][6 digits].',
      emptyPrompt: 'Enter a 21-character CIN and click Validate Format to check its structure and inspect decoded fields.'
    },
    LLPIN: {
      label: 'Limited Liability Partnership Identification Number (LLPIN)',
      placeholder: 'e.g., AAB-1234',
      hint: 'Observed MCA format: 3 letters followed by 4 digits (e.g., AAA-1234). Hyphen is optional for convenience.',
      emptyPrompt: 'Enter a 7-character LLPIN (e.g., AAA-1234; hyphen optional) and click Validate Format to check its observed structure.'
    }
  };

  let currentMode = 'CIN';
  let copyTimerId = null;
  let activeCopyBtn = null;

  const elements = {
    navToggle: document.querySelector('.nav-toggle'),
    primaryNav: document.getElementById('primary-nav'),
    modeButtons: document.querySelectorAll('.mode-btn'),
    modeLinks: document.querySelectorAll('[data-select-mode]'),
    form: document.getElementById('checker-form'),
    label: document.getElementById('identifier-label'),
    input: document.getElementById('identifier-input'),
    hint: document.getElementById('identifier-hint'),
    feedback: document.getElementById('error-region'),
    clearBtn: document.getElementById('clear-btn'),
    cinExamples: document.getElementById('cin-examples'),
    llpinExamples: document.getElementById('llpin-examples'),
    exampleChips: document.querySelectorAll('.example-chip'),
    resultsPanel: document.getElementById('results-panel'),
    resultsEmpty: document.getElementById('results-empty'),
    resultsEmptyNotice: document.querySelector('#results-empty .empty-notice'),
    resultsOutput: document.getElementById('results-output')
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function resetCopyState() {
    if (copyTimerId) {
      clearTimeout(copyTimerId);
      copyTimerId = null;
    }
    if (activeCopyBtn) {
      activeCopyBtn.textContent = 'Copy';
      activeCopyBtn.classList.remove('is-copied', 'is-copy-error');
      activeCopyBtn = null;
    }
  }

  function clearFeedback() {
    elements.feedback.innerHTML = '';
    elements.feedback.className = 'feedback-region';
    elements.feedback.hidden = true;
    elements.input.classList.remove('is-invalid');
    elements.input.removeAttribute('aria-invalid');
  }

  function resetResultsView() {
    resetCopyState();
    elements.resultsPanel.classList.remove('has-output');
    elements.resultsEmpty.hidden = false;
    elements.resultsOutput.hidden = true;
    elements.resultsOutput.innerHTML = '';
  }

  function createCopyButton(valueToCopy) {
    const btn = el('button', 'btn-copy', 'Copy');
    btn.type = 'button';
    btn.setAttribute('aria-label', `Copy ${valueToCopy}`);

    btn.addEventListener('click', () => {
      resetCopyState();
      activeCopyBtn = btn;

      const setCopyStatus = (label, stateClass) => {
        if (activeCopyBtn !== btn) return;
        btn.textContent = label;
        btn.classList.add(stateClass);
        copyTimerId = setTimeout(() => {
          resetCopyState();
        }, 1800);
      };

      const finishCopy = () => setCopyStatus('Copied!', 'is-copied');
      const failCopy = () => setCopyStatus('Copy failed', 'is-copy-error');

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(valueToCopy).then(finishCopy).catch(() => {
          fallbackCopyText(valueToCopy, finishCopy, failCopy);
        });
      } else {
        fallbackCopyText(valueToCopy, finishCopy, failCopy);
      }
    });

    return btn;
  }

  function fallbackCopyText(text, onDone, onError) {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    try {
      const copied = document.execCommand('copy');
      if (copied) {
        onDone();
      } else {
        onError();
      }
    } catch (_) {
      onError();
    }
    document.body.removeChild(temp);
  }

  function createExternalLink(href, label, className) {
    const link = el('a', className, label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function renderValidationErrors(result) {
    elements.feedback.innerHTML = '';
    elements.feedback.className = 'feedback-region is-error';
    elements.input.classList.add('is-invalid');
    elements.input.setAttribute('aria-invalid', 'true');

    if (result.errors.length === 1) {
      elements.feedback.textContent = result.errors[0].message;
    } else {
      const heading = el('p', 'feedback-heading', `${result.type} structural check failed:`);
      elements.feedback.appendChild(heading);

      const list = el('ul', 'feedback-list');
      result.errors.forEach((err) => {
        list.appendChild(el('li', '', err.message));
      });
      elements.feedback.appendChild(list);
    }

    elements.feedback.hidden = false;
  }

  function revealResultsOnNarrowScreens() {
    if (window.innerWidth <= 960 && typeof elements.resultsPanel.scrollIntoView === 'function') {
      elements.resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function buildResultHeader(identifier, entityMetaText) {
    const header = el('div', 'result-header');
    const badges = el('div', 'result-badges');
    badges.appendChild(el('span', 'status-pill status-pill-success', 'Valid Format'));
    badges.appendChild(el('span', 'status-pill status-pill-unverified', 'Not MCA Verified'));
    header.appendChild(badges);

    const idRow = el('div', 'result-id-row');
    idRow.appendChild(el('p', 'result-id mono', identifier));
    idRow.appendChild(createCopyButton(identifier));
    header.appendChild(idRow);

    header.appendChild(el('p', 'result-entity-meta', entityMetaText));
    return header;
  }

  function buildWarningsBox(title, warnings) {
    const warnBox = el('div', 'result-warnings');
    warnBox.appendChild(el('p', 'result-warnings-title', title));
    const warnList = el('ul', 'result-warnings-list');
    warnings.forEach((warn) => {
      warnList.appendChild(el('li', '', warn.message));
    });
    warnBox.appendChild(warnList);
    return warnBox;
  }

  function renderDecodedCIN(decoded) {
    const container = elements.resultsOutput;
    container.innerHTML = '';

    // 1. Header with status pills, identifier, copy button
    container.appendChild(
      buildResultHeader(
        decoded.identifier,
        `Entity type: ${decoded.entityType} · Format is valid. MCA existence has not been verified.`
      )
    );

    // 2. Six decoded CIN sections
    const fieldsList = el('dl', 'decoded-fields');
    decoded.fields.forEach((field) => {
      const card = el('div', 'decoded-field');

      const top = el('div', 'decoded-field-top');
      const labelEl = el('dt', 'decoded-field-label');
      labelEl.textContent = `${field.label} `;
      labelEl.appendChild(el('span', 'decoded-field-pos', `(${field.position})`));
      top.appendChild(labelEl);

      top.appendChild(el('span', `field-tag field-tag-${field.status}`, field.badge));
      card.appendChild(top);

      card.appendChild(el('dd', 'decoded-field-value', field.value));
      if (field.note) {
        card.appendChild(el('p', 'decoded-field-note', field.note));
      }
      fieldsList.appendChild(card);
    });
    container.appendChild(fieldsList);

    // 3. Separate NIC Reference Recognition panel
    const nic = decoded.nicRecognition;
    const nicPanel = el('div', 'nic-panel');
    const nicHeader = el('div', 'nic-panel-header');
    nicHeader.appendChild(el('h3', 'nic-panel-title', 'NIC Reference Recognition (Separate Check)'));
    nicHeader.appendChild(
      el(
        'span',
        `field-tag ${nic.recognizedInNic2008 ? 'field-tag-ok' : 'field-tag-warning'}`,
        nic.recognizedInNic2008 ? 'NIC 2008 Match' : nic.recognizedInNic2004 ? 'NIC 2004 Only' : 'Not in Subset'
      )
    );
    nicPanel.appendChild(nicHeader);
    nicPanel.appendChild(el('p', 'nic-panel-status', `${nic.code}: ${nic.statusLabel}`));
    nicPanel.appendChild(el('p', 'nic-panel-text', nic.description));
    nicPanel.appendChild(
      el(
        'p',
        'nic-panel-meta',
        `Structural format: Valid (5 digits) · Historical NIC version: Not independently verified · ${nic.referenceNote} `
      )
    );
    nicPanel.lastChild.appendChild(
      createExternalLink(nic.finderUrl, 'Open MoSPI NIC 2008 Code Finder →', 'text-link')
    );
    container.appendChild(nicPanel);

    // 4. Historical & uncertain classification warnings (if any)
    if (decoded.warnings.length > 0) {
      container.appendChild(
        buildWarningsBox('Historical & classification notes (structure remains valid):', decoded.warnings)
      );
    }

    // 5. Non-verification disclaimer & MCA links
    const footer = el('div', 'result-disclaimer-box');
    footer.appendChild(el('p', '', decoded.disclaimer));
    const actions = el('div', 'result-actions');
    actions.appendChild(
      createExternalLink(decoded.verificationLinks.masterData, 'Verify on MCA', 'btn btn-outline btn-sm')
    );
    actions.appendChild(
      createExternalLink(decoded.verificationLinks.findCin, 'MCA Find CIN →', 'text-link')
    );
    footer.appendChild(actions);
    container.appendChild(footer);

    elements.resultsPanel.classList.add('has-output');
    elements.resultsEmpty.hidden = true;
    container.hidden = false;
    revealResultsOnNarrowScreens();
  }

  function renderValidLLPIN(result) {
    const refs = window.FileSureData.OFFICIAL_REFERENCES;
    const container = elements.resultsOutput;
    container.innerHTML = '';

    container.appendChild(
      buildResultHeader(
        result.normalized,
        'Entity type: LLP (Potential LLPIN) · Format is valid. MCA existence has not been verified.'
      )
    );

    const structureList = el('dl', 'decoded-fields');
    const structureCard = el('div', 'decoded-field');
    const top = el('div', 'decoded-field-top');
    const labelEl = el('dt', 'decoded-field-label', 'Observed Structure ');
    labelEl.appendChild(el('span', 'decoded-field-pos', '(AAA-1234)'));
    top.appendChild(labelEl);
    top.appendChild(el('span', 'field-tag field-tag-ok', 'Format Valid'));
    structureCard.appendChild(top);
    structureCard.appendChild(
      el('dd', 'decoded-field-value', `${result.sections.prefix} (3 letters) + ${result.sections.suffix} (4 digits)`)
    );
    structureCard.appendChild(
      el('p', 'decoded-field-note', 'Unlike a CIN, an LLPIN does not encode listing status, state, incorporation year, or company type.')
    );
    structureList.appendChild(structureCard);
    container.appendChild(structureList);

    if (result.warnings.length > 0) {
      container.appendChild(buildWarningsBox('Format notes:', result.warnings));
    }

    const footer = el('div', 'result-disclaimer-box');
    footer.appendChild(
      el('p', '', 'Passing structural checks does not establish that this LLPIN has been allotted or is currently active.')
    );
    const actions = el('div', 'result-actions');
    actions.appendChild(
      createExternalLink(refs.mcaMasterData, 'Verify on MCA', 'btn btn-outline btn-sm')
    );
    actions.appendChild(
      createExternalLink(refs.mcaFindLlpin, 'MCA Find LLPIN →', 'text-link')
    );
    footer.appendChild(actions);
    container.appendChild(footer);

    elements.resultsPanel.classList.add('has-output');
    elements.resultsEmpty.hidden = true;
    container.hidden = false;
    revealResultsOnNarrowScreens();
  }

  function setMode(mode) {
    if (!MODE_CONFIG[mode] || mode === currentMode) {
      return;
    }

    currentMode = mode;
    const config = MODE_CONFIG[mode];

    elements.modeButtons.forEach((btn) => {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    elements.label.textContent = config.label;
    elements.input.placeholder = config.placeholder;
    elements.hint.textContent = config.hint;
    if (elements.resultsEmptyNotice) {
      elements.resultsEmptyNotice.textContent = config.emptyPrompt;
    }
    elements.input.value = '';

    elements.cinExamples.hidden = mode !== 'CIN';
    elements.llpinExamples.hidden = mode !== 'LLPIN';

    clearFeedback();
    resetResultsView();
  }

  function closeMobileNav() {
    if (!elements.primaryNav || !elements.navToggle) return;
    elements.primaryNav.classList.remove('is-open');
    elements.navToggle.setAttribute('aria-expanded', 'false');
  }

  // Mobile navigation toggle
  if (elements.navToggle && elements.primaryNav) {
    elements.navToggle.addEventListener('click', () => {
      const isOpen = elements.primaryNav.classList.toggle('is-open');
      elements.navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    elements.primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });
  }

  // Mode toggle buttons
  elements.modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setMode(btn.dataset.mode);
      elements.input.focus();
    });
  });

  // Navigation / footer shortcut links that preselect CIN or LLPIN mode
  elements.modeLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const targetMode = link.dataset.selectMode;
      if (targetMode) {
        setMode(targetMode);
      }
      closeMobileNav();
    });
  });

  // Sample test input buttons
  elements.exampleChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const mode = chip.dataset.exampleMode;
      const value = chip.dataset.exampleValue;
      if (mode && mode !== currentMode) {
        setMode(mode);
      }
      elements.input.value = value || '';
      clearFeedback();
      resetResultsView();
      elements.input.focus();
    });
  });

  // Clear stale errors and results whenever the user edits the input
  elements.input.addEventListener('input', () => {
    clearFeedback();
    resetResultsView();
  });

  // Clear / reset control
  elements.clearBtn.addEventListener('click', () => {
    elements.input.value = '';
    clearFeedback();
    resetResultsView();
    elements.input.focus();
  });

  // Submit handler: validate structurally, then decode CIN (never decode invalid input)
  elements.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const validation = window.FileSureValidation;
    const decoder = window.FileSureDecoder;

    if (!validation || typeof validation.validateIdentifier !== 'function') {
      clearFeedback();
      elements.feedback.textContent = 'Validation module failed to load.';
      elements.feedback.classList.add('is-error');
      elements.feedback.hidden = false;
      resetResultsView();
      return;
    }

    const result = validation.validateIdentifier(currentMode, elements.input.value);

    if (!result.structuralValid) {
      renderValidationErrors(result);
      resetResultsView();
      return;
    }

    clearFeedback();

    if (result.type === 'CIN') {
      const decoded = decoder && typeof decoder.decodeCIN === 'function'
        ? decoder.decodeCIN(result)
        : null;

      if (!decoded) {
        elements.feedback.textContent = 'CIN decoder module failed to load.';
        elements.feedback.classList.add('is-error');
        elements.feedback.hidden = false;
        resetResultsView();
        return;
      }

      renderDecodedCIN(decoded);
      return;
    }

    renderValidLLPIN(result);
  });
})();
