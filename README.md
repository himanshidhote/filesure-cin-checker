# FileSure — CIN & LLPIN Format Checker

A client-side web utility for validating Indian **Corporate Identification Number (CIN)** and **Limited Liability Partnership Identification Number (LLPIN)** formats and decoding structured CIN fields directly in the browser.

> **Important Disclaimer:** This tool performs **format validation and structural decoding only**. It is **not affiliated with the Ministry of Corporate Affairs (MCA)** and does **not perform live MCA verification**. A structurally valid CIN or LLPIN does **not** prove that an entity exists, was officially allotted the number, or is currently active, compliant, or operating. Always verify legal existence, status, and ownership on official MCA Master Data records.

---

## Project Overview

FileSure CIN & LLPIN Checker is designed as a clean, trustworthy compliance utility for Chartered Accountants, lawyers, business owners, and professionals. Rather than making unsupported claims about company existence, it clearly separates three distinct jobs:

1. **Structural Format Validation** — Checks length, character positions, normalization, and allowed character types in the browser.
2. **CIN Decoding & Reference Recognition** — Extracts the six positional CIN sections and looks up recognized state, company/ownership, and partial NIC industry references independently from structural validity.
3. **Authoritative MCA Verification *(External)*** — Links users directly to official MCA Master Data portals instead of pretending to verify records without an authoritative integration.

---

## Problem Statement

Indian business identification numbers (CINs and LLPINs) are frequently mistyped, pasted with extra spaces or invalid characters, or misunderstood:

- A 21-character CIN can look valid structurally while carrying an unrecognized, legacy, or conflicting classification code or an older NIC classification code (e.g., NIC 2004 vs. NIC 2008).
- Format checkers often wrongly treat valid syntax as proof that a company exists, or silently rewrite historical state codes (such as `DD`, `DH`, `TG`/`TS`, `OD`/`OR`, `UK`/`UT`).
- LLPINs are frequently mistaken for CIN-like encoded identifiers, even though they do not contain listing status, state, incorporation year, or company-type sections.

FileSure solves this by providing clear, exact error messages, honest separation between **format validity** and **reference recognition**, preserved historical codes, and transparent MCA verification links—all with zero backend dependencies.

---

## Key Features

- **CIN Structural Validation (21 characters)** — Enforces exact character-position rules with automatic whitespace trimming and uppercase normalization.
- **CIN Positional Decoding** — Extracts and explains all six CIN sections: Listing Status, Industry/NIC Code, State/Jurisdiction, Incorporation Year, Company/Ownership Type, and ROC Registration Number.
- **Separate NIC Reference Recognition** — Reports industry code recognition in a dedicated panel independent of structural validity (distinguishing the bundled partial NIC 2008 subset from legacy NIC 2004 codes such as `74140`).
- **Historical & Uncertain Classification Handling** — Preserves original input codes without rewriting them, flagging historical territories (`DD`, `DH`), alternate state codes (`TG`/`TS`, `OD`/`OR`, `UK`/`UT`), and conflicting/varying company-type descriptions (`FLC`, `FTC`, `GAP`, `GAT`) with caution notes.
- **LLPIN Structural Validation (`AAA-1234`)** — Validates the observed three-letter, hyphen, four-digit pattern (accepting omitted hyphens as a display convenience while rejecting misplaced or multiple hyphens) without displaying CIN-specific fields.
- **Exact Error Messages & Accessibility** — Specific field-level errors, `role="alert"` live regions, `aria-invalid` tracking, keyboard-friendly navigation, native `<details>`/`<summary>` FAQs, and immediate stale-result clearing when input changes.
- **Workflow Utilities** — Mode switcher (`CIN` / `LLPIN`), built-in sample inputs, one-click `Copy` (with fallback and reset safety), `Clear` reset button, and direct external links to official MCA and MoSPI portals.
- **Responsive Design** — Clean navy/blue financial-compliance UI verified on desktop (`1280×800`) and mobile (`390×844`).

---

## Screenshots

### Homepage
![FileSure CIN & LLPIN Checker homepage](screenshots/homepage.png)

### Valid CIN Result (`U74140DL2020PTC123456`)
Full decoded breakdown showing all six CIN sections, separate NIC 2004 recognition panel, historical/classification notes, `Not MCA Verified` pill, `Copy` button, and MCA verification links.

![Decoded valid CIN result](screenshots/cin-valid-result.png)

### Invalid CIN Result (`X74140DL2020PTC123456`)
Exact error feedback with `aria-invalid` styling; no decoded or success card is rendered.

![Invalid CIN error state](screenshots/cin-invalid-result.png)

### Valid LLPIN Result (`AAB-1234`)
Unified results card displaying the observed `AAA-1234` structure and documentation caveat—without any CIN-specific fields.

![Valid LLPIN result](screenshots/llpin-result.png)

### Automated Test Results (`tests/validation-tests.html`)
24 / 24 validation and reference tests passing in the browser (0 failed).

![Validation test suite results](screenshots/test-results.png)

---

## CIN & LLPIN Validation Rules

### 1. CIN Structure (`21` alphanumeric characters, no separators)

Pattern: `[L/U][00000][AA][0000][AAA][000000]`

| Position | Length | Section | Structural Rule | Reference Check (Separate) |
| --- | --- | --- | --- | --- |
| `1` | 1 | Listing status | `L` or `U` | Listed / Unlisted (independent of public/private or government ownership) |
| `2–6` | 5 | Industry / NIC code | 5 digits | Checked against bundled partial NIC 2008 / legacy NIC 2004 reference |
| `7–8` | 2 | State / jurisdiction | 2 letters | Lookup across 40 current, historical (`DD`, `DH`), and alternate (`TG`/`TS`, `OD`/`OR`, `UK`/`UT`) codes |
| `9–12` | 4 | Incorporation year | 4 digits, not in the future | Soft warning if earlier than `1850` |
| `13–15` | 3 | Company / ownership type | 3 letters | Lookup across 12 documented codes (`PTC`, `PLC`, `OPC`, `GOI`, `SGC`, `FLC`, `FTC`, `GAP`, `GAT`, `NPL`, `ULL`, `ULT`) |
| `16–21` | 6 | ROC registration number | 6 digits | Extracted directly as an identifier |

**Structural validity vs. code recognition:** Unrecognized state codes, unrecognized company-type codes, historical/alternate variations, conflicting descriptions (e.g., `FLC`), or industry codes missing from the partial NIC subset generate **warnings** only and do **not** invalidate a structurally valid CIN.

### 2. LLPIN Observed Format (`AAA-1234`)

| Rule | Behaviour |
| --- | --- |
| Empty / whitespace-only | Rejected (`Please enter a CIN or LLPIN.`) |
| Lowercase / surrounding spaces | Trimmed and uppercased |
| Hyphen separator | Canonical `AAA-1234` accepted; omitted hyphen (`AAA1234`) accepted and normalized for display convenience; misplaced or multiple hyphens rejected |
| Length | 7 alphanumeric characters (excluding optional canonical hyphen) |
| Prefix (chars 1–3) | Must be 3 ASCII letters |
| Suffix (chars 4–7) | Must be 4 digits |
| Special characters / internal spaces | Rejected |
| MCA existence | Never claimed (`mcaVerified: false`) |

*Research caveat:* Official MCA LLP registers (such as the 2012 LLP list containing `AAB-1234`) confirm the three-letter, hyphen, four-digit structure, but a complete formal allocation specification was not established in the reviewed sources. The format rule is therefore presented as an observed convention.

---

## Technology Stack

- **HTML5** — Semantic structure, accessible forms, native `<details>`/`<summary>` accordions
- **CSS3** — Custom properties design system, CSS Grid / Flexbox, responsive breakpoints
- **Vanilla JavaScript (ES6+)** — Modular browser globals (`FileSureData`, `FileSureValidation`, `FileSureDecoder`) with zero frameworks, build tools, or runtime dependencies
- **SVG** — Inline-friendly vector brand mark and favicon

No backend, database, external API calls, analytics, or `localStorage`/`sessionStorage` are used.

---

## Folder Structure

```text
filesure-cin-checker/
├── index.html                  # Main application markup, layout, FAQ, and official links
├── README.md                   # Project documentation
├── .gitignore                  # OS, editor, and temporary file exclusions
├── assets/
│   └── images/
│       └── filesure-mark.svg   # Brand mark and favicon
├── css/
│   └── style.css               # Design tokens, component styles, and responsive layout
├── js/
│   ├── data.js                 # State codes, company-type codes, partial NIC lookup, messages
│   ├── validation.js           # Pure CIN and LLPIN structural validators + separate lookups
│   ├── decoder.js              # CIN positional extraction and view-model builder
│   └── app.js                  # DOM controller (UI state, errors, copy/clear, rendering)
├── screenshots/
│   ├── homepage.png            # Working homepage
│   ├── cin-valid-result.png    # Valid CIN decoded breakdown (U74140DL2020PTC123456)
│   ├── cin-invalid-result.png  # Invalid CIN error state (X74140DL2020PTC123456)
│   ├── llpin-result.png        # Valid LLPIN result (AAB-1234)
│   └── test-results.png        # Validation test suite output (24 / 24 passed)
└── tests/
    ├── validation-tests.html   # 24 tests: CIN/LLPIN validation, state/company/NIC lookups
    ├── decoder-tests.html      # 6 tests: CIN decoding, historical/caution flags, null guards
    └── llpin-tests.html        # 12 tests: LLPIN canonical, optional hyphen, edge cases
```

---

## Setup & Running Locally

No installation, compilation, or package manager is required.

### Option 1 — Open Directly
1. Download or clone the repository.
2. Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2 — Serve Locally (Recommended for Clipboard API)
Because some browsers restrict `navigator.clipboard` on `file://` URLs (the app includes an automatic fallback), serving over `localhost` provides the smoothest experience:

- **Python 3:** `python -m http.server 8000` then open `http://localhost:8000/`
- **VS Code Live Server:** Right-click `index.html` → **Open with Live Server**
- **Node.js (`npx`):** `npx serve .`

To run the automated test suites in your browser, open:
- `tests/validation-tests.html`
- `tests/decoder-tests.html`
- `tests/llpin-tests.html`

---

## Test Results

All three browser-based test suites were executed against the live application with **zero console errors**:

| Test Suite | File | Result | Coverage |
| --- | --- | --- | --- |
| Validation & Reference Suite | `tests/validation-tests.html` | **24 / 24 passed (0 failed)** | Valid/invalid CINs, lowercase/space normalization, historical/alternate state codes (`DD`, `TG`, `UT`, `OR`), unknown codes (`ZZ`, `XYZ`), `FLC` conflict note, `GOI`/`SGC`/`OPC`/`NPL`/`FTC`/`GAP`/`GAT`/`ULL`/`ULT`, NIC 2004 vs. 2008, early/future years, LLPIN rules |
| CIN Decoder Suite | `tests/decoder-tests.html` | **6 / 6 passed (0 failed)** | Six-section extraction (`U74140DL2020PTC123456`, `L27100MH1907PLC000260`), NIC separation, historical/alternate badges, `FLC`/unknown cautions, early-year flag, `null` return for invalid CINs/LLPINs |
| LLPIN Integration Suite | `tests/llpin-tests.html` | **12 / 12 passed (0 failed)** | Canonical `AAB-1234`, lowercase/whitespace, optional omitted hyphen (`aab1234`), invalid prefix/suffix/both, leading/trailing/misplaced/multiple hyphens, length, spaces/special chars, CIN-in-LLPIN hint, decoder rejection |
| **Total** | | **42 / 42 passed (0 failed)** | **0 console errors** |

Additional manual/automated browser checks verified:
- Updated footer text renders cleanly: `FileSure CIN & LLPIN Format Checker — Client-side utility.`
- Live UI controls: mode switching (`CIN` ↔ `LLPIN`), all 4 sample buttons, `Validate Format`, `Clear` (resets input, errors, results, and pending copy state), `Copy` (`Copied!`), stale-result clearing on input edit, navigation shortcuts, and `<details>`/`<summary>` FAQ accordions.
- Responsiveness: zero horizontal overflow verified on desktop (`1280×800`) and mobile (`390×844`) across default, decoded CIN (with warnings), and LLPIN views.

---

## Limitations & Scope Boundaries

- **No Live MCA Verification:** Cannot confirm whether a company or LLP exists, is active, struck off, converted, government-owned, or compliant.
- **Partial NIC Reference Subset:** Only research-verified codes (`74101`–`74103`, `74109` in NIC 2008; `74140` in NIC 2004) are bundled. Codes outside this subset are marked as *not found in subset*—never as invalid CINs.
- **LLPIN Specification Caveat:** Based on MCA-issued examples (`AAA-1234`) rather than a complete published formal specification.
- **Historical & Ambiguous Codes:** Codes such as `DD`, `DH`, `TG`/`TS`, `OD`/`OR`, `UK`/`UT`, `FLC`, `FTC`, `GAP`, and `GAT` carry caution notes instead of definitive legal interpretations or silent rewriting.
- **Foreign Entity Identifiers Out of Scope:** `FCRN` and `FLLPIN` are not validated or decoded by this tool.
- **No Backend / Persistence:** No API calls, user accounts, database storage, or verification history logs.

---

## Official References

- [MCA Corporate Data Management — CIN Metadata (PDF)](https://www.mcacdm.nic.in/docs/metadata.pdf)
- [MCA Corporate Data Management — Company & LLP Master Details](https://mcacdm.nic.in/company-master-details)
- [MCA — Find CIN](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html)
- [MCA — Find LLPIN](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html)
- [MoSPI — NIC 2008 Code Finder](https://www.mospi.gov.in/nic-2008-codefinder)

---

## License / Submission Note

Built as a clean frontend utility project using HTML5, CSS3, and vanilla JavaScript. Reference data and disclaimers are based on the approved research specifications; verify live legal records directly via official MCA services.
