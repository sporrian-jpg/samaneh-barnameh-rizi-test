import { CompanyCode } from '../types';
import {
  ExcelParseProgress,
  ParsedExcelImportResult,
  parseExcelBuffer
} from '../utils/excelParserCore';

export interface ExcelWorkerRequest {
  buffer: ArrayBuffer;
  fileName: string;
  scopedCompany?: CompanyCode;
}

export type ExcelWorkerResponse =
  | { type: 'progress'; progress: ExcelParseProgress }
  | { type: 'done'; result: ParsedExcelImportResult }
  | { type: 'error'; message: string };

self.onmessage = (event: MessageEvent<ExcelWorkerRequest>) => {
  const { buffer, fileName, scopedCompany } = event.data;
  try {
    const result = parseExcelBuffer(buffer, fileName, {
      scopedCompany,
      onProgress: (progress) => {
        const msg: ExcelWorkerResponse = { type: 'progress', progress };
        self.postMessage(msg);
      }
    });
    const doneMsg: ExcelWorkerResponse = { type: 'done', result };
    self.postMessage(doneMsg);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'خطا در خواندن فایل اکسل. لطفاً فرمت فایل را بررسی کنید.';
    const errorMsg: ExcelWorkerResponse = { type: 'error', message };
    self.postMessage(errorMsg);
  }
};
