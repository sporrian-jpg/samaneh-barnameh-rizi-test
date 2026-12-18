import { Position } from '../types';
import { PastRetirementRecord } from '../data/mockData';
import type { ImportedFacilityStatsMap } from './excelParserCore';

const DB_NAME = 'mop_hr_positions_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv_store';

const KEY_POSITIONS = 'positions';
const KEY_PAST_RETIREMENTS = 'pastRetirements';
const KEY_FACILITY_STATS = 'facilityStats';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(value, key);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(key);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function loadPositionsFromDb(): Promise<Position[] | undefined> {
  try {
    return await idbGet<Position[]>(KEY_POSITIONS);
  } catch {
    return undefined;
  }
}

export async function savePositionsToDb(positions: Position[]): Promise<void> {
  try {
    await idbSet(KEY_POSITIONS, positions);
  } catch {
    // ignore storage errors
  }
}

export async function clearPositionsFromDb(): Promise<void> {
  try {
    await idbDelete(KEY_POSITIONS);
  } catch {
    // ignore
  }
}

export async function loadPastRetirementsFromDb(): Promise<PastRetirementRecord[] | undefined> {
  try {
    return await idbGet<PastRetirementRecord[]>(KEY_PAST_RETIREMENTS);
  } catch {
    return undefined;
  }
}

export async function savePastRetirementsToDb(records: PastRetirementRecord[]): Promise<void> {
  try {
    await idbSet(KEY_PAST_RETIREMENTS, records);
  } catch {
    // ignore
  }
}

export async function clearPastRetirementsFromDb(): Promise<void> {
  try {
    await idbDelete(KEY_PAST_RETIREMENTS);
  } catch {
    // ignore
  }
}

export async function loadFacilityStatsFromDb(): Promise<ImportedFacilityStatsMap | undefined> {
  try {
    return await idbGet<ImportedFacilityStatsMap>(KEY_FACILITY_STATS);
  } catch {
    return undefined;
  }
}

export async function saveFacilityStatsToDb(stats: ImportedFacilityStatsMap): Promise<void> {
  try {
    await idbSet(KEY_FACILITY_STATS, stats);
  } catch {
    // ignore
  }
}

export async function clearFacilityStatsFromDb(): Promise<void> {
  try {
    await idbDelete(KEY_FACILITY_STATS);
  } catch {
    // ignore
  }
}
