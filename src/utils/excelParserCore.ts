import * as XLSX from 'xlsx';
import {
  COMPANIES,
  CompanyCode,
  MISSING_DATA_LABEL,
  OIL_JOB_FAMILIES,
  Position
} from '../types';
import type { PastRetirementRecord } from '../data/mockData';
import type { FacilityWorkforceStats } from '../data/oilFacilitiesMapData';
import {
  computeJobFullCode,
  normalizeForSearch,
  normalizePositionGrade,
  toEnglishDigits
} from './formatters';

export type ImportedFacilityStatsMap = Record<string, FacilityWorkforceStats>;

export interface ParsedExcelImportResult {
  positions: Position[];
  pastRetirements: PastRetirementRecord[];
  facilityStats: ImportedFacilityStatsMap;
  facilityStatsCount: number;
  detectedSheets: string[];
  hasPastRetirementsSheet: boolean;
  hasFacilityStatsSheet: boolean;
  warnings: string[];
  missingFieldsSummary: { fieldLabel: string; missingCount: number }[];
}

export interface ExcelParseProgress {
  phase: 'reading' | 'scanning' | 'extracting';
  percent: number;
  processedRows?: number;
  totalRows?: number;
}

const EXACT_POSITION_NUMBER_HEADER = 'شماره سمت';
const EXACT_TITLE_HEADER = 'عنوان سمت';
const EXACT_GRADE_HEADER = 'پایه سمت سازمانی';
const EXACT_JOB_FAMILY_CODE_HEADER = 'کد خانواده شغلی';
const EXACT_JOB_SUB_FAMILY_CODE_HEADER = 'کد زیرخانواده شغلی';
const EXACT_JOB_LEVEL_CODE_HEADER = 'کد سطح';

const POSITION_NUMBER_FALLBACK_ALIASES = new Set([
  'شماره سمت',
  'کد سمت سازمانی',
  'positionnumber',
  'position_number'
]);

const TITLE_FALLBACK_ALIASES = new Set([
  'عنوان سمت',
  'عنوان سمت سازمانی',
  'title',
  'positiontitle'
]);

const GRADE_FALLBACK_ALIASES = new Set([
  'پایه سمت سازمانی',
  'پایه سمت',
  'پایه اصلی',
  'پایه',
  'grade',
  'maingrade'
]);

const JOB_FAMILY_CODE_FALLBACK_ALIASES = new Set([
  'کد خانواده شغلی',
  'کد خانواده',
  'کدخانواده شغلی',
  'کدخانواده',
  'jobfamilycode'
]);

const JOB_SUB_FAMILY_CODE_FALLBACK_ALIASES = new Set([
  'کد زیرخانواده شغلی',
  'کد زیر خانواده شغلی',
  'کد زیرخانواده',
  'کد زیر خانواده',
  'کدزیرخانواده شغلی',
  'jobsubfamilycode'
]);

const JOB_LEVEL_CODE_FALLBACK_ALIASES = new Set([
  'کد سطح',
  'کد سطح شغلی',
  'کدسطح',
  'سطح شغلی',
  'joblevelcode'
]);

const NON_ASCII_DIGIT_RE = /[\u06F0-\u06F9\u0660-\u0669]/;

const JOB_FAMILY_NAME_BY_CODE = new Map<string, string>();
const JOB_SUB_FAMILY_NAME_BY_KEY = new Map<string, string>();

for (const fam of OIL_JOB_FAMILIES) {
  JOB_FAMILY_NAME_BY_CODE.set(fam.familyCode, fam.familyName);
  for (const sub of fam.subFamilies) {
    JOB_SUB_FAMILY_NAME_BY_KEY.set(`${fam.familyCode}::${sub.subFamilyCode}`, sub.subFamilyName);
  }
}

function cleanCell(val: unknown): string {
  if (val === undefined || val === null) return '';
  const str = String(val)
    .replace(/€/g, ' - ')
    .replace(/á/g, '، ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!str || str === MISSING_DATA_LABEL || str === '—' || str === '-') return '';
  return str;
}

function normalizeHeaderKey(header: string): string {
  return normalizeForSearch(header, true).replace(/[:()\-_/.,]/g, '').trim();
}

function readCellRawValue(cell: XLSX.CellObject | undefined): string {
  if (!cell || cell.t === 'z') return '';
  const raw = cell.v !== undefined && cell.v !== null ? cell.v : cell.w;
  return cleanCell(raw);
}

function getHeaderRowValues(sheet: XLSX.WorkSheet, rowIdx: number, maxCol: number): string[] {
  const rowVals: string[] = new Array(maxCol + 1);
  for (let c = 0; c <= maxCol; c += 1) {
    const addr = XLSX.utils.encode_cell({ r: rowIdx, c });
    rowVals[c] = readCellRawValue(sheet[addr] as XLSX.CellObject | undefined);
  }
  return rowVals;
}

function findPositionColumns(headerRow: string[]): {
  positionNumberCols: number[];
  titleCols: number[];
  gradeCols: number[];
  jobFamilyCodeCols: number[];
  jobSubFamilyCodeCols: number[];
  jobLevelCodeCols: number[];
  score: number;
} {
  const exactPosCols: number[] = [];
  const fallbackPosCols: number[] = [];
  const exactTitleCols: number[] = [];
  const fallbackTitleCols: number[] = [];
  const exactGradeCols: number[] = [];
  const fallbackGradeCols: number[] = [];
  const exactFamilyCols: number[] = [];
  const fallbackFamilyCols: number[] = [];
  const exactSubFamilyCols: number[] = [];
  const fallbackSubFamilyCols: number[] = [];
  const exactLevelCols: number[] = [];
  const fallbackLevelCols: number[] = [];

  for (let colIdx = 0; colIdx < headerRow.length; colIdx += 1) {
    const headerStr = headerRow[colIdx];
    if (!headerStr) continue;
    const norm = normalizeHeaderKey(headerStr);

    if (norm === EXACT_POSITION_NUMBER_HEADER) {
      exactPosCols.push(colIdx);
    } else if (POSITION_NUMBER_FALLBACK_ALIASES.has(norm)) {
      fallbackPosCols.push(colIdx);
    }

    if (norm === EXACT_TITLE_HEADER) {
      exactTitleCols.push(colIdx);
    } else if (TITLE_FALLBACK_ALIASES.has(norm)) {
      fallbackTitleCols.push(colIdx);
    }

    if (norm === EXACT_GRADE_HEADER) {
      exactGradeCols.push(colIdx);
    } else if (GRADE_FALLBACK_ALIASES.has(norm)) {
      fallbackGradeCols.push(colIdx);
    }

    if (norm === EXACT_JOB_FAMILY_CODE_HEADER) {
      exactFamilyCols.push(colIdx);
    } else if (JOB_FAMILY_CODE_FALLBACK_ALIASES.has(norm)) {
      fallbackFamilyCols.push(colIdx);
    }

    if (norm === EXACT_JOB_SUB_FAMILY_CODE_HEADER) {
      exactSubFamilyCols.push(colIdx);
    } else if (JOB_SUB_FAMILY_CODE_FALLBACK_ALIASES.has(norm)) {
      fallbackSubFamilyCols.push(colIdx);
    }

    if (norm === EXACT_JOB_LEVEL_CODE_HEADER) {
      exactLevelCols.push(colIdx);
    } else if (JOB_LEVEL_CODE_FALLBACK_ALIASES.has(norm)) {
      fallbackLevelCols.push(colIdx);
    }
  }

  const positionNumberCols = exactPosCols.length > 0 ? exactPosCols : fallbackPosCols;
  const titleCols = exactTitleCols.length > 0 ? exactTitleCols : fallbackTitleCols;
  const gradeCols = exactGradeCols.length > 0 ? exactGradeCols : fallbackGradeCols;
  const jobFamilyCodeCols = exactFamilyCols.length > 0 ? exactFamilyCols : fallbackFamilyCols;
  const jobSubFamilyCodeCols = exactSubFamilyCols.length > 0 ? exactSubFamilyCols : fallbackSubFamilyCols;
  const jobLevelCodeCols = exactLevelCols.length > 0 ? exactLevelCols : fallbackLevelCols;

  let score = 0;
  if (positionNumberCols.length > 0) score += 1;
  if (titleCols.length > 0) score += 1;
  if (gradeCols.length > 0) score += 1;
  if (jobFamilyCodeCols.length > 0) score += 1;
  if (jobSubFamilyCodeCols.length > 0) score += 1;
  if (jobLevelCodeCols.length > 0) score += 1;
  if (exactPosCols.length > 0) score += 2;
  if (exactTitleCols.length > 0) score += 2;
  if (exactGradeCols.length > 0) score += 2;
  if (exactFamilyCols.length > 0) score += 2;
  if (exactSubFamilyCols.length > 0) score += 2;
  if (exactLevelCols.length > 0) score += 2;

  return {
    positionNumberCols,
    titleCols,
    gradeCols,
    jobFamilyCodeCols,
    jobSubFamilyCodeCols,
    jobLevelCodeCols,
    score
  };
}

function inspectSheetHeaders(sheet: XLSX.WorkSheet): {
  headerRowIdx: number;
  positionNumberCols: number[];
  titleCols: number[];
  gradeCols: number[];
  jobFamilyCodeCols: number[];
  jobSubFamilyCodeCols: number[];
  jobLevelCodeCols: number[];
  score: number;
  startRow: number;
  endRow: number;
} {
  const ref = sheet['!ref'];
  if (!ref) {
    return {
      headerRowIdx: 0,
      positionNumberCols: [],
      titleCols: [],
      gradeCols: [],
      jobFamilyCodeCols: [],
      jobSubFamilyCodeCols: [],
      jobLevelCodeCols: [],
      score: 0,
      startRow: 0,
      endRow: -1
    };
  }

  const range = XLSX.utils.decode_range(ref);
  const maxCol = Math.min(range.e.c, 250);
  const maxScanRow = Math.min(range.e.r, range.s.r + 14);

  let bestRowIdx = range.s.r;
  let bestPosCols: number[] = [];
  let bestTitleCols: number[] = [];
  let bestGradeCols: number[] = [];
  let bestFamilyCols: number[] = [];
  let bestSubFamilyCols: number[] = [];
  let bestLevelCols: number[] = [];
  let bestScore = -1;

  for (let r = range.s.r; r <= maxScanRow; r += 1) {
    const rowVals = getHeaderRowValues(sheet, r, maxCol);
    const {
      positionNumberCols,
      titleCols,
      gradeCols,
      jobFamilyCodeCols,
      jobSubFamilyCodeCols,
      jobLevelCodeCols,
      score
    } = findPositionColumns(rowVals);
    if (score > bestScore) {
      bestScore = score;
      bestRowIdx = r;
      bestPosCols = positionNumberCols;
      bestTitleCols = titleCols;
      bestGradeCols = gradeCols;
      bestFamilyCols = jobFamilyCodeCols;
      bestSubFamilyCols = jobSubFamilyCodeCols;
      bestLevelCols = jobLevelCodeCols;
    }
  }

  return {
    headerRowIdx: bestRowIdx,
    positionNumberCols: bestPosCols,
    titleCols: bestTitleCols,
    gradeCols: bestGradeCols,
    jobFamilyCodeCols: bestFamilyCols,
    jobSubFamilyCodeCols: bestSubFamilyCols,
    jobLevelCodeCols: bestLevelCols,
    score: bestScore,
    startRow: range.s.r,
    endRow: range.e.r
  };
}

function fastToEnglishDigits(str: string): string {
  if (!str) return '';
  return NON_ASCII_DIGIT_RE.test(str) ? toEnglishDigits(str) : str;
}

function normalizeJobCodeTwoDigits(raw: string): string {
  if (!raw) return '';
  const eng = fastToEnglishDigits(raw).trim();
  if (!eng) return '';
  const digits = eng.replace(/\D/g, '');
  if (!digits) return eng;
  return digits.length === 1 ? digits.padStart(2, '0') : digits;
}

function normalizeJobLevelCode(raw: string): string {
  if (!raw) return '';
  const eng = fastToEnglishDigits(raw).trim();
  if (!eng) return '';
  const digits = eng.replace(/\D/g, '');
  if (!digits) return eng;
  return digits.replace(/^0+(?=\d)/, '');
}

export function parseExcelBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  options?: {
    scopedCompany?: CompanyCode;
    onProgress?: (progress: ExcelParseProgress) => void;
  }
): ParsedExcelImportResult {
  options?.onProgress?.({ phase: 'reading', percent: 15 });

  const lowerName = fileName.toLowerCase();
  const isDelimitedText =
    lowerName.endsWith('.csv') || lowerName.endsWith('.tsv') || lowerName.endsWith('.txt');

  const readOpts: XLSX.ParsingOptions = {
    cellFormula: false,
    cellHTML: false,
    cellStyles: false,
    cellNF: false,
    cellDates: false,
    bookProps: false,
    raw: true
  };

  const workbook = isDelimitedText
    ? XLSX.read(new TextDecoder('utf-8').decode(buffer), { ...readOpts, type: 'string' })
    : XLSX.read(buffer, { ...readOpts, type: 'array' });

  const detectedSheets = workbook.SheetNames || [];
  if (detectedSheets.length === 0) {
    throw new Error('فایل اکسل فاقد کاربرگ (Sheet) معتبر است.');
  }

  options?.onProgress?.({ phase: 'scanning', percent: 45 });

  // Identify target sheet by scanning ONLY header rows (top 15 rows), never full sheets
  const preferredSheetName = detectedSheets.find(name => {
    const n = normalizeForSearch(name, true);
    return n.includes('سمت') || n.includes('شاغل') || n.includes('position');
  });

  let selectedSheetName = preferredSheetName || detectedSheets[0];
  let selectedMeta = inspectSheetHeaders(workbook.Sheets[selectedSheetName]);

  if (
    selectedMeta.positionNumberCols.length === 0 ||
    selectedMeta.titleCols.length === 0 ||
    selectedMeta.gradeCols.length === 0 ||
    selectedMeta.jobFamilyCodeCols.length === 0 ||
    selectedMeta.jobSubFamilyCodeCols.length === 0 ||
    selectedMeta.jobLevelCodeCols.length === 0
  ) {
    for (const name of detectedSheets) {
      if (name === selectedSheetName) continue;
      const meta = inspectSheetHeaders(workbook.Sheets[name]);
      if (meta.score > selectedMeta.score) {
        selectedSheetName = name;
        selectedMeta = meta;
      }
      if (
        selectedMeta.positionNumberCols.length > 0 &&
        selectedMeta.titleCols.length > 0 &&
        selectedMeta.gradeCols.length > 0 &&
        selectedMeta.jobFamilyCodeCols.length > 0 &&
        selectedMeta.jobSubFamilyCodeCols.length > 0 &&
        selectedMeta.jobLevelCodeCols.length > 0
      ) {
        break;
      }
    }
  }

  if (selectedMeta.positionNumberCols.length === 0 && selectedMeta.titleCols.length === 0) {
    throw new Error(
      'ستون‌های «شماره سمت» و «عنوان سمت» در فایل اکسل یافت نشدند. لطفاً وجود سرستون‌های «شماره سمت» و «عنوان سمت» را بررسی کنید.'
    );
  }

  const posSheet = workbook.Sheets[selectedSheetName];
  const posColLetters = selectedMeta.positionNumberCols.map(c => XLSX.utils.encode_col(c));
  const titleColLetters = selectedMeta.titleCols.map(c => XLSX.utils.encode_col(c));
  const gradeColLetters = selectedMeta.gradeCols.map(c => XLSX.utils.encode_col(c));
  const jobFamilyColLetters = selectedMeta.jobFamilyCodeCols.map(c => XLSX.utils.encode_col(c));
  const jobSubFamilyColLetters = selectedMeta.jobSubFamilyCodeCols.map(c => XLSX.utils.encode_col(c));
  const jobLevelColLetters = selectedMeta.jobLevelCodeCols.map(c => XLSX.utils.encode_col(c));

  const firstDataRow = selectedMeta.headerRowIdx + 1;
  const lastRow = selectedMeta.endRow;
  const totalRows = Math.max(0, lastRow - firstDataRow + 1);

  const defaultCompany: CompanyCode = options?.scopedCompany || 'HQ';
  const defaultCompanyName = options?.scopedCompany
    ? COMPANIES[options.scopedCompany].name
    : MISSING_DATA_LABEL;
  const batchStamp = Date.now();

  const positions: Position[] = [];
  const progressInterval = Math.max(1000, Math.floor(totalRows / 10));

  options?.onProgress?.({
    phase: 'extracting',
    percent: 55,
    processedRows: 0,
    totalRows
  });

  for (let r = firstDataRow; r <= lastRow; r += 1) {
    const excelRowNumStr = String(r + 1);

    let rawPosNum = '';
    for (let i = 0; i < posColLetters.length; i += 1) {
      const cell = posSheet[posColLetters[i] + excelRowNumStr] as XLSX.CellObject | undefined;
      if (cell) {
        const val = readCellRawValue(cell);
        if (val) {
          rawPosNum = val;
          break;
        }
      }
    }

    let title = '';
    for (let i = 0; i < titleColLetters.length; i += 1) {
      const cell = posSheet[titleColLetters[i] + excelRowNumStr] as XLSX.CellObject | undefined;
      if (cell) {
        const val = readCellRawValue(cell);
        if (val) {
          title = val;
          break;
        }
      }
    }

    let rawGrade = '';
    for (let i = 0; i < gradeColLetters.length; i += 1) {
      const cell = posSheet[gradeColLetters[i] + excelRowNumStr] as XLSX.CellObject | undefined;
      if (cell) {
        const val = readCellRawValue(cell);
        if (val) {
          rawGrade = val;
          break;
        }
      }
    }

    let rawFamilyCode = '';
    for (let i = 0; i < jobFamilyColLetters.length; i += 1) {
      const cell = posSheet[jobFamilyColLetters[i] + excelRowNumStr] as XLSX.CellObject | undefined;
      if (cell) {
        const val = readCellRawValue(cell);
        if (val) {
          rawFamilyCode = val;
          break;
        }
      }
    }

    let rawSubFamilyCode = '';
    for (let i = 0; i < jobSubFamilyColLetters.length; i += 1) {
      const cell = posSheet[jobSubFamilyColLetters[i] + excelRowNumStr] as XLSX.CellObject | undefined;
      if (cell) {
        const val = readCellRawValue(cell);
        if (val) {
          rawSubFamilyCode = val;
          break;
        }
      }
    }

    let rawLevelCode = '';
    for (let i = 0; i < jobLevelColLetters.length; i += 1) {
      const cell = posSheet[jobLevelColLetters[i] + excelRowNumStr] as XLSX.CellObject | undefined;
      if (cell) {
        const val = readCellRawValue(cell);
        if (val) {
          rawLevelCode = val;
          break;
        }
      }
    }

    if (rawPosNum || title) {
      const positionNumber = fastToEnglishDigits(rawPosNum);
      const grade = rawGrade ? normalizePositionGrade(rawGrade) : '';
      const jobFamilyCode = rawFamilyCode ? normalizeJobCodeTwoDigits(rawFamilyCode) : '';
      const jobSubFamilyCode = rawSubFamilyCode ? normalizeJobCodeTwoDigits(rawSubFamilyCode) : '';
      const jobLevelCode = rawLevelCode ? normalizeJobLevelCode(rawLevelCode) : '';
      const jobFamilyName = jobFamilyCode ? (JOB_FAMILY_NAME_BY_CODE.get(jobFamilyCode) || '') : '';
      const jobSubFamilyName =
        jobFamilyCode && jobSubFamilyCode
          ? (JOB_SUB_FAMILY_NAME_BY_KEY.get(`${jobFamilyCode}::${jobSubFamilyCode}`) || '')
          : '';
      const jobFullCode = computeJobFullCode(jobFamilyCode, jobSubFamilyCode, jobLevelCode);

      const rowOffset = r - firstDataRow + 1;
      positions.push({
        id: `real-pos-${rowOffset}-${positionNumber || batchStamp}`,
        positionNumber,
        title,
        company: defaultCompany,
        companyName: defaultCompanyName,
        management: '',
        organization: '',
        subOrganization: '',
        layer5: '',
        department: '',
        province: '',
        regionCode: '',
        regionName: '',
        genderRequirement: '',
        location: '',
        occupancyStatus: '',
        recruitmentPlan: null,
        grade,
        isRotational: null,
        isShiftWork: null,
        supervisorTitle: '',
        degreeLevel: '',
        fieldOfStudy1: '',
        fieldOfStudyCode1: '',
        jobGroupingReview: '',
        postType: '',
        jobFamilyCode,
        jobFamilyName,
        jobSubFamilyCode,
        jobSubFamilyName,
        jobLevelCode,
        jobFullCode,
        isOrgStructureBlocked: false,
        requestStatus: 'بدون درخواست',
        history: []
      });
    }

    if (options?.onProgress && totalRows > 0 && (r - firstDataRow + 1) % progressInterval === 0) {
      const processedRows = r - firstDataRow + 1;
      const pct = 55 + Math.round((processedRows / totalRows) * 40);
      options.onProgress({
        phase: 'extracting',
        percent: Math.min(95, pct),
        processedRows,
        totalRows
      });
    }
  }

  options?.onProgress?.({
    phase: 'extracting',
    percent: 100,
    processedRows: totalRows,
    totalRows
  });

  return {
    positions,
    pastRetirements: [],
    facilityStats: {},
    facilityStatsCount: 0,
    detectedSheets,
    hasPastRetirementsSheet: false,
    hasFacilityStatsSheet: false,
    warnings: [],
    missingFieldsSummary: []
  };
}
