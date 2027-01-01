/**
 * FileSure CIN & LLPIN Format Checker
 * CIN Decoder Module (Stage 3)
 *
 * Pure decoding layer that extracts all six positional CIN sections
 * and pairs them with independent reference lookups (state, company type,
 * and NIC reference recognition) without fabricating company information
 * or claiming official MCA verification.
 */
(function (global) {
  'use strict';

  const DATA = global.FileSureData;
  const VALIDATION = global.FileSureValidation;

  /**
   * Build the structured decoded view-model for a validated CIN.
   * Accepts either a raw CIN string or the result object returned by
   * FileSureValidation.validateCIN(...).
   * Returns null if input is structurally invalid or not a CIN.
   */
  function decodeCIN(validationResultOrRaw, options) {
    const validated =
      validationResultOrRaw && typeof validationResultOrRaw === 'object'
        ? validationResultOrRaw
        : VALIDATION.validateCIN(validationResultOrRaw, options);

    if (
      !validated ||
      validated.type !== 'CIN' ||
      !validated.structuralValid ||
      !validated.sections ||
      !validated.references
    ) {
      return null;
    }

    const {
      listingStatus,
      industryCode,
      stateCode,
      incorporationYear,
      companyTypeCode,
      registrationNumber
    } = validated.sections;

    const { state, companyType, nic } = validated.references;
    const listingEntry = DATA.LISTING_STATUS_CODES[listingStatus] || {
      code: listingStatus,
      label: listingStatus,
      note: ''
    };

    const isEarlyYear = validated.warnings.some((w) => w.code === 'CIN_YEAR_EARLY');

    // State status badge & label (never rewrites historical/alternate codes)
    let stateStatus = 'ok';
    let stateBadge = 'Recognized';
    let stateValue = state.recognized ? `${state.name} (${state.code})` : `${stateCode} — Unknown or unsupported state code`;
    let stateNote = 'Registration jurisdiction extracted from CIN; may differ from the current registered office address.';

    if (!state.recognized) {
      stateStatus = 'unknown';
      stateBadge = 'Unrecognized';
    } else if (state.status === 'historical') {
      stateStatus = 'historical';
      stateBadge = 'Historical';
      stateNote = state.note || stateNote;
    } else if (state.status === 'alternate') {
      stateStatus = 'alternate';
      stateBadge = 'Alternate Code';
      stateNote = state.note || stateNote;
    }

    // Company / ownership type status badge & label
    let typeStatus = 'ok';
    let typeBadge = 'Recognized';
    let typeValue = companyType.recognized
      ? `${companyType.label} (${companyType.code})`
      : `${companyTypeCode} — Company type code not recognized`;
    let typeNote = companyType.recognized
      ? companyType.note
      : 'An unrecognized code may reflect a historical or less common classification. Confirm on MCA master data.';

    if (!companyType.recognized) {
      typeStatus = 'unknown';
      typeBadge = 'Unrecognized';
    } else if (companyType.caution) {
      typeStatus = 'warning';
      typeBadge = 'Verify on MCA';
    }

    // Separate NIC reference recognition block (independent of structural validity)
    let nicStatus = 'unknown';
    let nicStatusLabel = 'Not found in bundled NIC 2008 subset';
    let nicDescription = 'Industry code contains five valid digits, but this code is not in the bundled partial NIC 2008 reference. Do not treat this as proof that the CIN is invalid.';

    if (nic.recognizedInNic2008) {
      nicStatus = 'ok';
      nicStatusLabel = 'Recognized in NIC 2008 subset';
      nicDescription = nic.nic2008Description;
    } else if (nic.recognizedInNic2004) {
      nicStatus = 'historical';
      nicStatusLabel = 'Recognized in NIC 2004 (legacy)';
      nicDescription = nic.nic2004Description;
    }

    const fields = [
      {
        key: 'listingStatus',
        position: 'Pos 1',
        label: 'Listing Status',
        raw: listingStatus,
        value: listingEntry.label,
        badge: 'Structural',
        status: 'ok',
        note: listingEntry.note
      },
      {
        key: 'industryCode',
        position: 'Pos 2–6',
        label: 'Industry / NIC Code',
        raw: industryCode,
        value: `${industryCode} (5-digit format valid)`,
        badge: 'Format Valid',
        status: 'ok',
        note: 'Classification recognition is shown separately below under NIC Reference Recognition.'
      },
      {
        key: 'stateCode',
        position: 'Pos 7–8',
        label: 'State / Jurisdiction',
        raw: stateCode,
        value: stateValue,
        badge: stateBadge,
        status: stateStatus,
        note: stateNote
      },
      {
        key: 'incorporationYear',
        position: 'Pos 9–12',
        label: 'Incorporation Year',
        raw: incorporationYear,
        value: incorporationYear,
        badge: isEarlyYear ? 'Early Year' : 'Extracted',
        status: isEarlyYear ? 'warning' : 'ok',
        note: isEarlyYear
          ? 'Year is before 1850. Verify the historical incorporation record against MCA master data.'
          : 'Four-digit year extracted from CIN; does not prove actual incorporation without MCA records.'
      },
      {
        key: 'companyTypeCode',
        position: 'Pos 13–15',
        label: 'Company / Ownership Type',
        raw: companyTypeCode,
        value: typeValue,
        badge: typeBadge,
        status: typeStatus,
        note: typeNote
      },
      {
        key: 'registrationNumber',
        position: 'Pos 16–21',
        label: 'ROC Registration Number',
        raw: registrationNumber,
        value: registrationNumber,
        badge: 'Extracted',
        status: 'ok',
        note: 'Registrar of Companies registration identifier — not a phone number, PIN code, or GST number.'
      }
    ];

    const classificationNotes = validated.warnings.map((w) => ({
      field: w.field,
      code: w.code,
      message: w.message
    }));

    return {
      type: 'CIN',
      identifier: validated.normalized,
      original: validated.original,
      entityType: 'Company (Potential CIN)',
      structuralValid: true,
      mcaVerified: false,
      summaryMessage: validated.summaryMessage,
      disclaimer:
        'Format validation does not confirm the existence, active status, compliance, or government ownership of this company.',
      fields,
      nicRecognition: {
        code: industryCode,
        structuralFormatValid: true,
        recognizedInNic2008: nic.recognizedInNic2008,
        recognizedInNic2004: nic.recognizedInNic2004,
        status: nicStatus,
        statusLabel: nicStatusLabel,
        description: nicDescription,
        historicalVerified: false,
        isPartialReference: nic.isPartialReference,
        referenceNote: DATA.NIC_REFERENCE.note,
        finderUrl: DATA.OFFICIAL_REFERENCES.mospiNic2008Finder
      },
      warnings: classificationNotes,
      verificationLinks: {
        masterData: DATA.OFFICIAL_REFERENCES.mcaMasterData,
        findCin: DATA.OFFICIAL_REFERENCES.mcaFindCin
      }
    };
  }

  global.FileSureDecoder = Object.freeze({
    version: 'stage-3',
    decodeCIN
  });
})(window);
