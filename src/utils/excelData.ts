import * as XLSX from 'xlsx';
import { CompanyCode } from '../types';
import { normalizeForSearch } from './formatters';
import {
  ExcelParseProgress,
  ImportedFacilityStatsMap,
  ParsedExcelImportResult,
  parseExcelBuffer
} from './excelParserCore';
import type { ExcelWorkerResponse } from '../workers/excelImport.worker';

export type {
  ExcelParseProgress,
  ImportedFacilityStatsMap,
  ParsedExcelImportResult
};

export function makeFacilityStatsKey(
  company: CompanyCode,
  provinceOrMapId: string,
  facilityName: string
): string {
  return `${company}::${normalizeForSearch(provinceOrMapId, true)}::${normalizeForSearch(
    facilityName,
    true
  )}`;
}

const POSITION_TEMPLATE_HEADERS = [
  'شماره سمت',
  'عنوان سمت',
  'پایه سمت سازمانی',
  'کد خانواده شغلی',
  'کد زیرخانواده شغلی',
  'کد سطح'
];

export async function parseExcelWorkbook(
  file: File,
  options?: {
    scopedCompany?: CompanyCode;
    onProgress?: (progress: ExcelParseProgress) => void;
  }
): Promise<ParsedExcelImportResult> {
  const buffer = await file.arrayBuffer();

  if (typeof Worker !== 'undefined') {
    return new Promise<ParsedExcelImportResult>((resolve, reject) => {
      let worker: Worker;
      try {
        worker = new Worker(
          new URL('../workers/excelImport.worker.ts', import.meta.url),
          { type: 'module' }
        );
      } catch {
        // Fallback to main thread if worker instantiation fails
        try {
          resolve(
            parseExcelBuffer(buffer, file.name, {
              scopedCompany: options?.scopedCompany,
              onProgress: options?.onProgress
            })
          );
        } catch (err) {
          reject(err);
        }
        return;
      }

      worker.onmessage = (event: MessageEvent<ExcelWorkerResponse>) => {
        const msg = event.data;
        if (msg.type === 'progress') {
          options?.onProgress?.(msg.progress);
        } else if (msg.type === 'done') {
          worker.terminate();
          resolve(msg.result);
        } else if (msg.type === 'error') {
          worker.terminate();
          reject(new Error(msg.message));
        }
      };

      worker.onerror = () => {
        worker.terminate();
        // Fallback if worker fails to load/execute
        try {
          resolve(
            parseExcelBuffer(buffer, file.name, {
              scopedCompany: options?.scopedCompany,
              onProgress: options?.onProgress
            })
          );
        } catch (err) {
          reject(err);
        }
      };

      worker.postMessage(
        {
          buffer,
          fileName: file.name,
          scopedCompany: options?.scopedCompany
        },
        [buffer]
      );
    });
  }

  return parseExcelBuffer(buffer, file.name, {
    scopedCompany: options?.scopedCompany,
    onProgress: options?.onProgress
  });
}

export function downloadExcelTemplate() {
  const wb = XLSX.utils.book_new();

  const positionsSheet = XLSX.utils.aoa_to_sheet([POSITION_TEMPLATE_HEADERS]);
  positionsSheet['!cols'] = POSITION_TEMPLATE_HEADERS.map(() => ({ wch: 28 }));
  XLSX.utils.book_append_sheet(wb, positionsSheet, 'سمت‌ها و شاغلین');

  const guideRows = [
    ['ستون', 'توضیح'],
    ['شماره سمت', 'شماره سمت از این ستون خوانده می‌شود.'],
    ['عنوان سمت', 'عنوان سمت از این ستون خوانده می‌شود.'],
    ['پایه سمت سازمانی', 'پایه سمت سازمانی از این ستون خوانده می‌شود (مانند 02 تا 17، A تا D، 21 تا 24 و 99).'],
    ['کد خانواده شغلی', 'کد دو رقمی خانواده شغلی از این ستون خوانده می‌شود (مانند 10، 18، 22، 38).'],
    ['کد زیرخانواده شغلی', 'کد دو رقمی زیرخانواده شغلی از این ستون خوانده می‌شود (مانند 12، 14، 22).'],
    ['کد سطح', 'کد سطح شغلی از این ستون خوانده می‌شود (مانند 0 تا 5، 8 یا 9).'],
    ['سایر ستون‌ها', 'سایر ستون‌های موجود در فایل اکسل در زمان بارگذاری نادیده گرفته می‌شوند.']
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 24 }, { wch: 75 }];
  XLSX.utils.book_append_sheet(wb, guideSheet, 'راهنمای تکمیل');

  XLSX.writeFile(wb, 'mop_real_data_template.xlsx');
}
