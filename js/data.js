/**
 * FileSure CIN & LLPIN Format Checker
 * Reference Data Module (Stage 2)
 *
 * Strictly separated from structural validation (js/validation.js).
 * Contains:
 * - Current, historical, and alternate CIN state / jurisdiction codes
 * - CIN company / ownership classification codes with evidence notes
 * - Listing status code labels
 * - Partial NIC reference data (clearly separated from structural format checks)
 * - Clean official MCA / MoSPI reference URLs
 * - Standard validation & recognition messages
 *
 * Note: Reference lists are not claimed to be exhaustive for all historical
 * or special Indian corporate records. Always confirm authoritative status
 * via official MCA Master Data records.
 */
(function (global) {
  'use strict';

  const LISTING_STATUS_CODES = Object.freeze({
    L: Object.freeze({
      code: 'L',
      label: 'Listed',
      note: 'Listing status is independent of public/private type and government ownership.'
    }),
    U: Object.freeze({
      code: 'U',
      label: 'Unlisted',
      note: 'Listing status is independent of public/private type and government ownership.'
    })
  });

  const STATE_CODES = Object.freeze({
    AN: Object.freeze({ code: 'AN', name: 'Andaman and Nicobar Islands', status: 'current', note: '' }),
    AP: Object.freeze({ code: 'AP', name: 'Andhra Pradesh', status: 'current', note: '' }),
    AR: Object.freeze({ code: 'AR', name: 'Arunachal Pradesh', status: 'current', note: '' }),
    AS: Object.freeze({ code: 'AS', name: 'Assam', status: 'current', note: '' }),
    BR: Object.freeze({ code: 'BR', name: 'Bihar', status: 'current', note: '' }),
    CH: Object.freeze({ code: 'CH', name: 'Chandigarh', status: 'current', note: '' }),
    CG: Object.freeze({ code: 'CG', name: 'Chhattisgarh', status: 'current', note: '' }),
    DD: Object.freeze({
      code: 'DD',
      name: 'Daman and Diu',
      status: 'historical',
      note: 'Former Union Territory merged in 2020 into Dadra and Nagar Haveli and Daman and Diu. Original historical code is preserved.'
    }),
    DH: Object.freeze({
      code: 'DH',
      name: 'Dadra and Nagar Haveli',
      status: 'historical',
      note: 'Former Union Territory merged in 2020 into Dadra and Nagar Haveli and Daman and Diu. Original historical code is preserved.'
    }),
    DL: Object.freeze({ code: 'DL', name: 'Delhi', status: 'current', note: '' }),
    GA: Object.freeze({ code: 'GA', name: 'Goa', status: 'current', note: '' }),
    GJ: Object.freeze({ code: 'GJ', name: 'Gujarat', status: 'current', note: '' }),
    HR: Object.freeze({ code: 'HR', name: 'Haryana', status: 'current', note: '' }),
    HP: Object.freeze({ code: 'HP', name: 'Himachal Pradesh', status: 'current', note: '' }),
    JK: Object.freeze({ code: 'JK', name: 'Jammu and Kashmir', status: 'current', note: '' }),
    JH: Object.freeze({ code: 'JH', name: 'Jharkhand', status: 'current', note: '' }),
    KA: Object.freeze({ code: 'KA', name: 'Karnataka', status: 'current', note: '' }),
    KL: Object.freeze({ code: 'KL', name: 'Kerala', status: 'current', note: '' }),
    LA: Object.freeze({
      code: 'LA',
      name: 'Ladakh',
      status: 'current',
      note: 'Included in consolidated reference tables; confirm registration jurisdiction against MCA records where needed.'
    }),
    LD: Object.freeze({ code: 'LD', name: 'Lakshadweep', status: 'current', note: '' }),
    MP: Object.freeze({ code: 'MP', name: 'Madhya Pradesh', status: 'current', note: '' }),
    MH: Object.freeze({ code: 'MH', name: 'Maharashtra', status: 'current', note: '' }),
    MN: Object.freeze({ code: 'MN', name: 'Manipur', status: 'current', note: '' }),
    ML: Object.freeze({ code: 'ML', name: 'Meghalaya', status: 'current', note: '' }),
    MZ: Object.freeze({ code: 'MZ', name: 'Mizoram', status: 'current', note: '' }),
    NL: Object.freeze({ code: 'NL', name: 'Nagaland', status: 'current', note: '' }),
    OD: Object.freeze({
      code: 'OD',
      name: 'Odisha',
      status: 'current',
      note: "MCA state-abbreviation table uses 'OD'. Alternate historical code 'OR' also appears in some references."
    }),
    OR: Object.freeze({
      code: 'OR',
      name: 'Odisha',
      status: 'alternate',
      note: "Alternate/historical code variation; MCA state-abbreviation table uses 'OD'. Original code is preserved."
    }),
    PB: Object.freeze({ code: 'PB', name: 'Punjab', status: 'current', note: '' }),
    PY: Object.freeze({ code: 'PY', name: 'Puducherry', status: 'current', note: '' }),
    RJ: Object.freeze({ code: 'RJ', name: 'Rajasthan', status: 'current', note: '' }),
    SK: Object.freeze({ code: 'SK', name: 'Sikkim', status: 'current', note: '' }),
    TS: Object.freeze({
      code: 'TS',
      name: 'Telangana',
      status: 'current',
      note: "MCA state-abbreviation table uses 'TS'. Alternate code 'TG' also appears across references."
    }),
    TG: Object.freeze({
      code: 'TG',
      name: 'Telangana',
      status: 'alternate',
      note: "Alternate code variation across references; MCA state-abbreviation table uses 'TS'. Original code is preserved."
    }),
    TN: Object.freeze({ code: 'TN', name: 'Tamil Nadu', status: 'current', note: '' }),
    TR: Object.freeze({ code: 'TR', name: 'Tripura', status: 'current', note: '' }),
    UK: Object.freeze({
      code: 'UK',
      name: 'Uttarakhand',
      status: 'current',
      note: "MCA state-abbreviation table uses 'UK'. Alternate code 'UT' also appears across references."
    }),
    UT: Object.freeze({
      code: 'UT',
      name: 'Uttarakhand',
      status: 'alternate',
      note: "Alternate code variation across references; MCA state-abbreviation table uses 'UK'. Original code is preserved."
    }),
    UP: Object.freeze({ code: 'UP', name: 'Uttar Pradesh', status: 'current', note: '' }),
    WB: Object.freeze({ code: 'WB', name: 'West Bengal', status: 'current', note: '' })
  });

  const COMPANY_TYPE_CODES = Object.freeze({
    PTC: Object.freeze({
      code: 'PTC',
      label: 'Private limited Indian non-government company',
      evidence: 'government-documented',
      caution: false,
      note: 'Documented in MoSPI Annual Survey of Industries CIN ownership-code table.'
    }),
    PLC: Object.freeze({
      code: 'PLC',
      label: 'Public limited Indian non-government company',
      evidence: 'government-documented',
      caution: false,
      note: 'Documented in MoSPI ownership-code table. Public status does not imply listed status.'
    }),
    OPC: Object.freeze({
      code: 'OPC',
      label: 'One Person Company',
      evidence: 'secondary-reference',
      caution: false,
      note: 'Appears in company classification references; not included in the MoSPI ownership-code table reviewed.'
    }),
    GOI: Object.freeze({
      code: 'GOI',
      label: 'Union Government company',
      evidence: 'government-documented',
      caution: false,
      note: 'Government ownership is distinct from listed/unlisted status. Confirm current classification on MCA master data.'
    }),
    SGC: Object.freeze({
      code: 'SGC',
      label: 'State Government company',
      evidence: 'government-documented',
      caution: false,
      note: 'Government ownership is distinct from listed/unlisted status. Confirm current classification on MCA master data.'
    }),
    FLC: Object.freeze({
      code: 'FLC',
      label: 'Special / legacy company classification',
      evidence: 'conflicting-sources',
      caution: true,
      note: 'Documentation conflict: MoSPI describes FLC as a public limited foreign company incorporated in India, whereas FIU-IND describes it as a financial lease company (public limited). MCA verification recommended.'
    }),
    FTC: Object.freeze({
      code: 'FTC',
      label: 'Private limited foreign company incorporated in India',
      evidence: 'government-documented',
      caution: true,
      note: 'Documented in MoSPI table. Distinct from a foreign company registered to operate in India (which uses FCRN).'
    }),
    GAP: Object.freeze({
      code: 'GAP',
      label: 'General Association Public / guarantee and association public',
      evidence: 'varying-description',
      caution: true,
      note: 'Government schedule documents this code, though descriptions vary across references. MCA verification recommended.'
    }),
    GAT: Object.freeze({
      code: 'GAT',
      label: 'General Association Private / guarantee and association private',
      evidence: 'varying-description',
      caution: true,
      note: 'Government schedule documents this code, though descriptions vary across references. MCA verification recommended.'
    }),
    NPL: Object.freeze({
      code: 'NPL',
      label: 'Section 25 / not-for-profit licence company',
      evidence: 'government-documented',
      caution: false,
      note: 'Documented in government ownership-code references for licensed not-for-profit companies (now governed under Section 8).'
    }),
    ULL: Object.freeze({
      code: 'ULL',
      label: 'Public company with unlimited liability',
      evidence: 'government-documented',
      caution: false,
      note: 'Documented in MoSPI Annual Survey of Industries CIN ownership-code table.'
    }),
    ULT: Object.freeze({
      code: 'ULT',
      label: 'Private company with unlimited liability',
      evidence: 'government-documented',
      caution: false,
      note: 'Documented in MoSPI Annual Survey of Industries CIN ownership-code table.'
    })
  });

  /**
   * Partial NIC reference subset containing only codes explicitly confirmed
   * during the approved research review. Missing entries do NOT indicate an
   * invalid CIN or an invalid NIC code.
   */
  const NIC_REFERENCE = Object.freeze({
    isPartialReference: true,
    note: 'Bundled lookup contains only a small research-verified subset. Use the official MoSPI NIC 2008 Code Finder for full classification lookup.',
    nic2008: Object.freeze({
      '74101': 'Specialised design activities (NIC 2008 subclass cited in research review)',
      '74102': 'Specialised design activities (NIC 2008 subclass cited in research review)',
      '74103': 'Specialised design activities (NIC 2008 subclass cited in research review)',
      '74109': 'Specialised design activities (NIC 2008 subclass cited in research review)'
    }),
    nic2004Legacy: Object.freeze({
      '74140': 'Business and management consultancy activities (NIC 2004; not the corresponding NIC 2008 subclass)'
    })
  });

  const OFFICIAL_REFERENCES = Object.freeze({
    cinMetadataPdf: 'https://www.mcacdm.nic.in/docs/metadata.pdf',
    mcaMasterData: 'https://mcacdm.nic.in/company-master-details',
    mcaFindCin: 'https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html',
    mcaFindLlpin: 'https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html',
    mospiNic2008Finder: 'https://www.mospi.gov.in/nic-2008-codefinder'
  });

  const MESSAGES = Object.freeze({
    EMPTY_INPUT: 'Please enter a CIN or LLPIN.',
    INTERNAL_SPACES: 'Spaces inside the identification number are not allowed.',
    SPECIAL_CHARS: 'Special characters are not allowed.',
    CIN_LENGTH: 'The entered identification number has an incorrect length. Expected a 21-character CIN.',
    CIN_LISTING: 'Invalid listing status. Expected L or U.',
    CIN_INDUSTRY: 'Industry code must contain five digits.',
    CIN_STATE_FORMAT: 'State code must contain two letters.',
    CIN_STATE_UNKNOWN: 'State code not recognized in the supported reference list.',
    CIN_YEAR_FORMAT: 'Incorporation year must contain four digits.',
    CIN_YEAR_FUTURE: 'Incorporation year cannot be in the future.',
    CIN_YEAR_EARLY: 'Incorporation year is unusually early (before 1850). Verify historical record against MCA master data.',
    CIN_TYPE_FORMAT: 'Company type code must contain three letters.',
    CIN_TYPE_UNKNOWN: 'Company type code not recognized. MCA verification recommended.',
    CIN_REG_NUMBER: 'Registration number must contain six digits.',
    NIC_NOT_FOUND: 'Industry code was not found in the selected NIC reference. Historical classification may apply.',
    LLPIN_LENGTH: 'The entered identification number has an incorrect length. Expected a 7-character LLPIN (e.g., AAA-1234).',
    LLPIN_MULTI_HYPHEN: 'Multiple hyphens are not allowed. Use AAA-1234 or omit the hyphen.',
    LLPIN_HYPHEN_POS: 'Invalid hyphen placement. Use AAA-1234 or omit the hyphen.',
    LLPIN_PREFIX: 'LLPIN must begin with three letters.',
    LLPIN_SUFFIX: 'LLPIN must end with four digits.',
    LLPIN_OBSERVED_NOTE: 'LLPIN format reflects commonly observed MCA-issued examples; a complete formal allocation specification is not established.',
    VALID_CIN: 'CIN structure is valid. MCA existence has not been verified.',
    VALID_LLPIN: 'LLPIN structure is valid. MCA existence has not been verified.'
  });

  global.FileSureData = Object.freeze({
    version: 'stage-2',
    LISTING_STATUS_CODES,
    STATE_CODES,
    COMPANY_TYPE_CODES,
    NIC_REFERENCE,
    OFFICIAL_REFERENCES,
    MESSAGES
  });
})(window);
