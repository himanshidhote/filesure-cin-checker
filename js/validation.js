/**
 * FileSure CIN & LLPIN Format Checker
 * Structural Validation Module (Stage 2)
 *
 * Pure, side-effect-free validation functions that strictly separate:
 * 1. Structural format checks (errors -> block structuralValid)
 * 2. Reference / historical / NIC recognition checks (warnings -> keep structuralValid intact)
 * 3. MCA existence verification (always mcaVerified: false; outside MVP scope)
 */
(function (global) {
  'use strict';

  const DATA = global.FileSureData;
  const MSG = DATA.MESSAGES;

  const RE_ASCII_ALNUM = /^[A-Z0-9]+$/;
  const RE_LLPIN_ALLOWED = /^[A-Z0-9-]+$/;
  const RE_LISTING = /^[LU]$/;
  const RE_TWO_LETTERS = /^[A-Z]{2}$/;
  const RE_THREE_LETTERS = /^[A-Z]{3}$/;
  const RE_FOUR_DIGITS = /^\d{4}$/;
  const RE_FIVE_DIGITS = /^\d{5}$/;
  const RE_SIX_DIGITS = /^\d{6}$/;
  const RE_INTERNAL_SPACE = /\s/;
  const EARLY_YEAR_THRESHOLD = 1850;

  function normalizeInput(rawValue) {
    const original = typeof rawValue === 'string' ? rawValue : '';
    const trimmed = original.trim();
    const uppercased = trimmed.toUpperCase();
    return { original, trimmed, uppercased };
  }

  function looksLikeLLPIN(uppercased) {
    return /^[A-Z]{3}-?\d{4}$/.test(uppercased);
  }

  function looksLikeCIN(uppercased) {
    return uppercased.length === 21 && RE_ASCII_ALNUM.test(uppercased);
  }

  /**
   * Independent reference lookup for state / jurisdiction codes.
   * Never affects CIN structural validity.
   */
  function lookupStateCode(code) {
    const key = typeof code === 'string' ? code.toUpperCase() : '';
    const entry = Object.prototype.hasOwnProperty.call(DATA.STATE_CODES, key)
      ? DATA.STATE_CODES[key]
      : null;

    if (!entry) {
      return {
        code: key,
        recognized: false,
        status: 'unknown',
        name: null,
        note: '',
        warning: MSG.CIN_STATE_UNKNOWN
      };
    }

    let warning = null;
    if (entry.status === 'historical') {
      warning = `State code '${entry.code}' (${entry.name}) is a historical territory code. ${entry.note}`;
    } else if (entry.status === 'alternate') {
      warning = `State code '${entry.code}' (${entry.name}) is an alternate code variation. ${entry.note}`;
    }

    return {
      code: entry.code,
      recognized: true,
      status: entry.status,
      name: entry.name,
      note: entry.note,
      warning
    };
  }

  /**
   * Independent reference lookup for company / ownership classification codes.
   * Never affects CIN structural validity.
   */
  function lookupCompanyTypeCode(code) {
    const key = typeof code === 'string' ? code.toUpperCase() : '';
    const entry = Object.prototype.hasOwnProperty.call(DATA.COMPANY_TYPE_CODES, key)
      ? DATA.COMPANY_TYPE_CODES[key]
      : null;

    if (!entry) {
      return {
        code: key,
        recognized: false,
        label: null,
        evidence: 'unknown',
        caution: true,
        note: '',
        warning: MSG.CIN_TYPE_UNKNOWN
      };
    }

    return {
      code: entry.code,
      recognized: true,
      label: entry.label,
      evidence: entry.evidence,
      caution: entry.caution,
      note: entry.note,
      warning: entry.caution ? `${entry.code}: ${entry.note}` : null
    };
  }

  /**
   * Independent NIC reference lookup.
   * Strictly separated from CIN 5-digit structural validation.
   */
  function lookupNicReference(code) {
    const key = typeof code === 'string' ? code : '';
    const nic2008 = DATA.NIC_REFERENCE.nic2008;
    const nic2004 = DATA.NIC_REFERENCE.nic2004Legacy;

    const nic2008Description = Object.prototype.hasOwnProperty.call(nic2008, key)
      ? nic2008[key]
      : null;
    const nic2004Description = Object.prototype.hasOwnProperty.call(nic2004, key)
      ? nic2004[key]
      : null;

    const recognizedInNic2008 = Boolean(nic2008Description);
    const recognizedInNic2004 = Boolean(nic2004Description);

    let warning = null;
    if (!recognizedInNic2008 && recognizedInNic2004) {
      warning = `Industry code '${key}' is recognized in NIC 2004 (${nic2004Description}), not in the bundled NIC 2008 reference. Historical classification has not been independently verified.`;
    } else if (!recognizedInNic2008) {
      warning = MSG.NIC_NOT_FOUND;
    }

    return {
      code: key,
      recognizedInNic2008,
      recognizedInNic2004,
      nic2008Description,
      nic2004Description,
      isPartialReference: DATA.NIC_REFERENCE.isPartialReference,
      historicalVerified: false,
      warning
    };
  }

  /**
   * Validate a 21-character Indian CIN structurally.
   * Reference lookups (state, company type, NIC) are executed separately
   * and attached as `references` / `warnings` without affecting `structuralValid`.
   */
  function validateCIN(rawValue, options) {
    const opts = options || {};
    const currentYear = Number.isInteger(opts.currentYear)
      ? opts.currentYear
      : new Date().getFullYear();

    const { original, trimmed, uppercased } = normalizeInput(rawValue);
    const errors = [];
    const warnings = [];

    const result = {
      type: 'CIN',
      original,
      normalized: uppercased,
      structuralValid: false,
      mcaVerified: false,
      errors,
      warnings,
      sections: null,
      references: null,
      summaryMessage: ''
    };

    // 1. Empty check
    if (!trimmed) {
      errors.push({ field: 'input', code: 'EMPTY_INPUT', message: MSG.EMPTY_INPUT });
      result.summaryMessage = MSG.EMPTY_INPUT;
      return result;
    }

    // 2. Internal spaces check
    if (RE_INTERNAL_SPACE.test(uppercased)) {
      errors.push({ field: 'input', code: 'INTERNAL_SPACES', message: MSG.INTERNAL_SPACES });
      result.summaryMessage = MSG.INTERNAL_SPACES;
      return result;
    }

    // 3. Disallowed symbols check (before length so special characters are clearly reported)
    if (!RE_ASCII_ALNUM.test(uppercased)) {
      const hint = looksLikeLLPIN(uppercased)
        ? ' This looks like an LLPIN — switch to the LLPIN tab to check it.'
        : '';
      errors.push({ field: 'input', code: 'SPECIAL_CHARS', message: MSG.SPECIAL_CHARS + hint });
      result.summaryMessage = errors[0].message;
      return result;
    }

    // 4. Length check (exactly 21 characters)
    if (uppercased.length !== 21) {
      const hint = looksLikeLLPIN(uppercased)
        ? ' This matches the 7-character LLPIN length — try switching to the LLPIN tab.'
        : ` Received ${uppercased.length} character${uppercased.length === 1 ? '' : 's'}.`;
      const message = MSG.CIN_LENGTH + hint;
      errors.push({ field: 'length', code: 'CIN_LENGTH', message });
      result.summaryMessage = message;
      return result;
    }

    // Extract the 6 CIN positional sections
    const listingStatus = uppercased.slice(0, 1);
    const industryCode = uppercased.slice(1, 6);
    const stateCode = uppercased.slice(6, 8);
    const incorporationYear = uppercased.slice(8, 12);
    const companyTypeCode = uppercased.slice(12, 15);
    const registrationNumber = uppercased.slice(15, 21);

    // 5. Section 1 — Listing status (L or U)
    if (!RE_LISTING.test(listingStatus)) {
      errors.push({ field: 'listingStatus', code: 'CIN_LISTING', message: MSG.CIN_LISTING });
    }

    // 6. Section 2 — Industry code (5 digits, structure only)
    if (!RE_FIVE_DIGITS.test(industryCode)) {
      errors.push({ field: 'industryCode', code: 'CIN_INDUSTRY', message: MSG.CIN_INDUSTRY });
    }

    // 7. Section 3 — State code (2 letters, structure only)
    if (!RE_TWO_LETTERS.test(stateCode)) {
      errors.push({ field: 'stateCode', code: 'CIN_STATE_FORMAT', message: MSG.CIN_STATE_FORMAT });
    }

    // 8. Section 4 — Incorporation year (4 digits, not in the future)
    if (!RE_FOUR_DIGITS.test(incorporationYear)) {
      errors.push({ field: 'incorporationYear', code: 'CIN_YEAR_FORMAT', message: MSG.CIN_YEAR_FORMAT });
    } else {
      const yearNum = Number(incorporationYear);
      if (yearNum > currentYear) {
        errors.push({ field: 'incorporationYear', code: 'CIN_YEAR_FUTURE', message: MSG.CIN_YEAR_FUTURE });
      } else if (yearNum < EARLY_YEAR_THRESHOLD) {
        warnings.push({ field: 'incorporationYear', code: 'CIN_YEAR_EARLY', message: MSG.CIN_YEAR_EARLY });
      }
    }

    // 9. Section 5 — Company type code (3 letters, structure only)
    if (!RE_THREE_LETTERS.test(companyTypeCode)) {
      errors.push({ field: 'companyTypeCode', code: 'CIN_TYPE_FORMAT', message: MSG.CIN_TYPE_FORMAT });
    }

    // 10. Section 6 — ROC registration number (6 digits)
    if (!RE_SIX_DIGITS.test(registrationNumber)) {
      errors.push({ field: 'registrationNumber', code: 'CIN_REG_NUMBER', message: MSG.CIN_REG_NUMBER });
    }

    // Block success / decoded sections when any structural check fails
    if (errors.length > 0) {
      result.summaryMessage = errors[0].message;
      return result;
    }

    // All structural checks passed
    result.structuralValid = true;
    result.sections = {
      listingStatus,
      industryCode,
      stateCode,
      incorporationYear,
      companyTypeCode,
      registrationNumber
    };

    // Separate reference recognition checks (do not invalidate structural result)
    const stateRef = lookupStateCode(stateCode);
    const companyTypeRef = lookupCompanyTypeCode(companyTypeCode);
    const nicRef = lookupNicReference(industryCode);

    result.references = {
      state: stateRef,
      companyType: companyTypeRef,
      nic: nicRef
    };

    if (stateRef.warning) {
      warnings.push({
        field: 'stateCode',
        code: stateRef.recognized ? `STATE_${stateRef.status.toUpperCase()}` : 'CIN_STATE_UNKNOWN',
        message: stateRef.warning
      });
    }
    if (companyTypeRef.warning) {
      warnings.push({
        field: 'companyTypeCode',
        code: companyTypeRef.recognized ? 'TYPE_CAUTION' : 'CIN_TYPE_UNKNOWN',
        message: companyTypeRef.warning
      });
    }
    if (nicRef.warning) {
      warnings.push({
        field: 'industryCode',
        code: nicRef.recognizedInNic2004 ? 'NIC_2004_ONLY' : 'NIC_NOT_FOUND',
        message: nicRef.warning
      });
    }

    result.summaryMessage = MSG.VALID_CIN;
    return result;
  }

  /**
   * Validate an LLPIN against the observed AAA-1234 format.
   * Accepts canonical hyphenated form (AAA-1234) and omitted hyphen (AAA1234)
   * as an input convenience while rejecting misplaced or multiple hyphens.
   */
  function validateLLPIN(rawValue) {
    const { original, trimmed, uppercased } = normalizeInput(rawValue);
    const errors = [];
    const warnings = [];

    const result = {
      type: 'LLPIN',
      original,
      normalized: uppercased,
      normalizedCompact: '',
      usedHyphen: false,
      structuralValid: false,
      mcaVerified: false,
      errors,
      warnings,
      sections: null,
      references: null,
      summaryMessage: ''
    };

    // 1. Empty check
    if (!trimmed) {
      errors.push({ field: 'input', code: 'EMPTY_INPUT', message: MSG.EMPTY_INPUT });
      result.summaryMessage = MSG.EMPTY_INPUT;
      return result;
    }

    // 2. Internal spaces check
    if (RE_INTERNAL_SPACE.test(uppercased)) {
      errors.push({ field: 'input', code: 'INTERNAL_SPACES', message: MSG.INTERNAL_SPACES });
      result.summaryMessage = MSG.INTERNAL_SPACES;
      return result;
    }

    // 3. Disallowed symbols check (hyphen is checked separately below)
    if (!RE_LLPIN_ALLOWED.test(uppercased)) {
      errors.push({ field: 'input', code: 'SPECIAL_CHARS', message: MSG.SPECIAL_CHARS });
      result.summaryMessage = MSG.SPECIAL_CHARS;
      return result;
    }

    // 4. Hyphen count & placement check before normalization
    const hyphenCount = (uppercased.match(/-/g) || []).length;
    let compact = uppercased;

    if (hyphenCount > 1) {
      errors.push({ field: 'hyphen', code: 'LLPIN_MULTI_HYPHEN', message: MSG.LLPIN_MULTI_HYPHEN });
      result.summaryMessage = MSG.LLPIN_MULTI_HYPHEN;
      return result;
    }

    if (hyphenCount === 1) {
      if (uppercased.length !== 8) {
        const isMisplacedAtLen7 = uppercased.length === 7 && uppercased.charAt(3) !== '-';
        const code = isMisplacedAtLen7 ? 'LLPIN_HYPHEN_POS' : 'LLPIN_LENGTH';
        const message = isMisplacedAtLen7
          ? MSG.LLPIN_HYPHEN_POS
          : `${MSG.LLPIN_LENGTH} Received ${uppercased.length - 1} alphanumeric characters.`;
        errors.push({ field: isMisplacedAtLen7 ? 'hyphen' : 'length', code, message });
        result.summaryMessage = message;
        return result;
      }
      if (uppercased.charAt(3) !== '-') {
        errors.push({ field: 'hyphen', code: 'LLPIN_HYPHEN_POS', message: MSG.LLPIN_HYPHEN_POS });
        result.summaryMessage = MSG.LLPIN_HYPHEN_POS;
        return result;
      }
      result.usedHyphen = true;
      compact = uppercased.slice(0, 3) + uppercased.slice(4);
    }

    // 5. Compact length check (must be 7 alphanumeric characters)
    if (compact.length !== 7) {
      const hint = looksLikeCIN(compact)
        ? ' This is 21 characters long and may be a CIN — try switching to the CIN tab.'
        : ` Received ${compact.length} character${compact.length === 1 ? '' : 's'}.`;
      const message = MSG.LLPIN_LENGTH + hint;
      errors.push({ field: 'length', code: 'LLPIN_LENGTH', message });
      result.summaryMessage = message;
      return result;
    }

    const prefix = compact.slice(0, 3);
    const suffix = compact.slice(3, 7);

    // 6. First three characters must be letters
    if (!RE_THREE_LETTERS.test(prefix)) {
      errors.push({ field: 'prefix', code: 'LLPIN_PREFIX', message: MSG.LLPIN_PREFIX });
    }

    // 7. Last four characters must be digits
    if (!RE_FOUR_DIGITS.test(suffix)) {
      errors.push({ field: 'suffix', code: 'LLPIN_SUFFIX', message: MSG.LLPIN_SUFFIX });
    }

    if (errors.length > 0) {
      result.summaryMessage = errors[0].message;
      return result;
    }

    // All structural checks passed
    result.structuralValid = true;
    result.normalizedCompact = compact;
    result.normalized = `${prefix}-${suffix}`;
    result.sections = { prefix, suffix };

    warnings.push({
      field: 'format',
      code: 'LLPIN_OBSERVED_CONVENTION',
      message: MSG.LLPIN_OBSERVED_NOTE
    });

    if (!result.usedHyphen) {
      warnings.push({
        field: 'hyphen',
        code: 'LLPIN_HYPHEN_OMITTED',
        message: `Hyphen omitted; normalized as '${result.normalized}' for display convenience.`
      });
    }

    result.summaryMessage = MSG.VALID_LLPIN;
    return result;
  }

  function validateIdentifier(type, rawValue, options) {
    if (type === 'LLPIN') {
      return validateLLPIN(rawValue);
    }
    return validateCIN(rawValue, options);
  }

  global.FileSureValidation = Object.freeze({
    version: 'stage-2',
    normalizeInput,
    lookupStateCode,
    lookupCompanyTypeCode,
    lookupNicReference,
    validateCIN,
    validateLLPIN,
    validateIdentifier
  });
})(window);
