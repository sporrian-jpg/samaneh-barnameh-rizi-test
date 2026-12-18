import React, { useEffect, useMemo, useState, useRef } from 'react';
import { buildMapModel, getPathBounds, getPathRings } from '@msameim181/iran-map-core';
import {
  countyBoundaries,
  countyCapitalMarkers,
  standardCatalogs,
  standardProvinceCatalogs
} from '@msameim181/iran-map-core/standard';
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Globe2,
  Layers,
  MapPin,
  RotateCcw,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ENERGY_COMMODITY_META,
  ENERGY_COMMODITY_ORDER,
  ENERGY_TRADE_CORRIDORS,
  EnergyCommodityCode,
  EnergyTradeCorridor,
  FACILITIES_BY_MAP_ID,
  FacilityWorkforceStats,
  getFacilityWorkforceStats,
  INTERNATIONAL_BORDER_DIVIDERS,
  MAP_COMPANIES,
  MAP_COMPANY_ORDER,
  MapCompanyCode,
  NEIGHBOR_COUNTRIES,
  NeighborCountryItem,
  OilFacilityItem,
  PROVINCE_OIL_FACILITIES,
  ProvinceOilFacilities
} from '../data/oilFacilitiesMapData';
import { MISSING_DATA_LABEL } from '../types';
import { makeFacilityStatsKey } from '../utils/excelData';
import { toPersianDigits } from '../utils/formatters';
import { getUserApprovalLevel } from '../utils/approvalWorkflow';
import { IRAN_PROVINCES_CITIES, normalizeProvinceName } from '../data/iranCities';
import {
  CountySettlementItem,
  getCountySettlements,
  matchFacilityToCountySettlements
} from '../data/countySettlementsData';
import niocLogo from '../assets/nioc-logo.svg';
import nigcLogo from '../assets/nigc-logo.svg';
import niordcLogo from '../assets/niordc-logo.svg';
import npcLogo from '../assets/npc-logo.png';

interface OilFacilitiesMapPageProps {
  onClose: () => void;
}

const COMPANY_LOGOS: Record<MapCompanyCode, { src: string; alt: string }> = {
  NIOC: { src: niocLogo, alt: 'نشان رسمی شرکت ملی نفت ایران' },
  NIGC: { src: nigcLogo, alt: 'نشان رسمی شرکت ملی گاز ایران' },
  NIORDC: { src: niordcLogo, alt: 'نشان رسمی شرکت ملی پالایش و پخش فرآورده‌های نفتی ایران' },
  NPC: { src: npcLogo, alt: 'نشان رسمی شرکت ملی صنایع پتروشیمی' }
};

const FEATURED_ISLAND_LABELS: Record<string, { label: string; dx: number; dy: number }> = {
  kharg: { label: 'خارک', dx: -14, dy: 12 },
  qeshm: { label: 'قشم', dx: 4, dy: 15 },
  kish: { label: 'کیش', dx: -8, dy: 13 },
  lavan: { label: 'لاوان', dx: -12, dy: 12 },
  siri: { label: 'سیری', dx: 0, dy: 12 }
};

/**
 * Crisp inline vector glyph inside a 10x10 centered emblem badge (-5..5)
 */
const CompanyMapGlyph: React.FC<{ code: MapCompanyCode }> = ({ code }) => {
  switch (code) {
    case 'NIOC':
      // Oil droplet
      return (
        <path
          d="M0 -3.4 C1.8 -1.1 2.7 0.3 2.7 1.6 A2.7 2.7 0 1 1 -2.7 1.6 C-2.7 0.3 -1.8 -1.1 0 -3.4 Z"
          fill="#ffffff"
        />
      );
    case 'NIGC':
      // Gas flame
      return (
        <path
          d="M0.3 -3.5 C1.9 -1.9 2.7 -0.4 2.5 1.2 C2.4 2.6 1.3 3.5 0 3.5 C-1.5 3.5 -2.6 2.4 -2.6 0.9 C-2.6 -0.3 -1.9 -1.3 -1.1 -2.1 C-1.1 -1.1 -0.6 -0.7 -0.2 -0.9 C-0.5 -1.8 -0.2 -2.8 0.3 -3.5 Z"
          fill="#ffffff"
        />
      );
    case 'NIORDC':
      // Refinery tower & tank
      return (
        <path
          d="M-2.7 3.1 L-2.7 -0.8 L-1.2 -0.8 L-1.2 -3.1 L0.4 -3.1 L0.4 -0.3 L2.7 -0.3 L2.7 3.1 Z M-1.9 0.4 L-1.9 2.2 L-0.4 2.2 L-0.4 0.4 Z M0.9 0.8 L0.9 2.2 L1.9 2.2 L1.9 0.8 Z"
          fill="#ffffff"
        />
      );
    case 'NPC':
      // Petrochemical benzene hexagon ring
      return (
        <g>
          <polygon
            points="0,-3.2 2.8,-1.6 2.8,1.6 0,3.2 -2.8,1.6 -2.8,-1.6"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="0" r="1.15" fill="#ffffff" />
        </g>
      );
  }
};

const normalizeGeoTitle = (value: string): string =>
  value
    .trim()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const CITY_TO_COUNTY_ALIASES: Record<string, string[]> = {
  'جزیره خارک': ['بوشهر'],
  'خارک': ['بوشهر'],
  'جزیره لاوان': ['بندر لنگه'],
  'لاوان': ['بندر لنگه'],
  'جزایر خلیج فارس': ['قشم', 'بندر لنگه'],
  'بیستون': ['هرسین'],
  'یاسوج': ['بویراحمد'],
  'دهدشت': ['کهگیلویه'],
  'بازرگان': ['ماکو'],
  'پارس آباد مغان': ['پارس آباد'],
  'قصرشیرین': ['قصر شیرین'],
  'بندرانزلی': ['بندر انزلی'],
  'پلدختر': ['پل دختر'],
  'آق قلا': ['آق قلا'],
  'بندر ماهشهر': ['ماهشهر', 'بندر ماهشهر'],
  'بندرعباس': ['بندرعباس'],
  'بندر دیلم': ['دیلم'],
  'بندر جاسک': ['جاسک'],
  'بندر گناوه': ['گناوه'],
  'ری': ['ری', 'شهرری']
};

const getFacilityCityParts = (cityField: string): string[] =>
  cityField
    .split('/')
    .map(part => normalizeGeoTitle(part))
    .filter(Boolean);

const matchFacilityCitiesToCounties = (
  cityField: string,
  provinceCounties: typeof countyBoundaries
): string[] => {
  const matchedIds = new Set<string>();
  const parts = getFacilityCityParts(cityField);

  for (const part of parts) {
    const stripped = normalizeGeoTitle(
      part.replace(/^بندر\s+/, '').replace(/^جزیره\s+/, '').replace(/^شهر\s+/, '')
    );
    const aliasTargets = [
      ...(CITY_TO_COUNTY_ALIASES[part] || []),
      ...(CITY_TO_COUNTY_ALIASES[stripped] || [])
    ].map(normalizeGeoTitle);

    for (const county of provinceCounties) {
      const cName = normalizeGeoTitle(county.faName);
      if (
        cName === part ||
        cName === stripped ||
        aliasTargets.includes(cName) ||
        (stripped.length >= 3 && (cName.includes(stripped) || part.includes(cName)))
      ) {
        matchedIds.add(county.id);
      }
    }
  }

  return Array.from(matchedIds);
};

const isPointInRings = (x: number, y: number, rings: number[][][]): boolean => {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0];
      const yi = ring[i][1];
      const xj = ring[j][0];
      const yj = ring[j][1];
      const intersect =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
      if (intersect) inside = !inside;
    }
  }
  return inside;
};

interface PlacedCountySettlement extends CountySettlementItem {
  x: number;
  y: number;
  facilities: { companyCode: MapCompanyCode; facility: OilFacilityItem }[];
}

export const OilFacilitiesMapPage: React.FC<OilFacilitiesMapPageProps> = ({ onClose }) => {
  const {
    positions,
    currentUser,
    setFilterProvince,
    setSelectedCompanyTab,
    isUsingRealData,
    facilityStatsByKey
  } = useApp();

  const resolveFacilityStats = (
    fac: OilFacilityItem,
    code: MapCompanyCode,
    prov: ProvinceOilFacilities
  ): FacilityWorkforceStats | null => {
    if (!isUsingRealData) {
      return getFacilityWorkforceStats(fac, code, prov.mapId);
    }
    const candidateKeys = [
      makeFacilityStatsKey(code, prov.mapId, fac.name),
      makeFacilityStatsKey(code, prov.faName, fac.name),
      makeFacilityStatsKey(code, prov.appProvinceName, fac.name)
    ];
    for (const key of candidateKeys) {
      if (facilityStatsByKey[key]) {
        return facilityStatsByKey[key];
      }
    }
    return null;
  };

  const isDeputy =
    currentUser.role === 'admin' || getUserApprovalLevel(currentUser) === 'deputy';
  const lockedMapCompany: MapCompanyCode | null =
    !isDeputy && currentUser.company && currentUser.company !== 'HQ' && currentUser.company !== 'INDEP'
      ? (currentUser.company as MapCompanyCode)
      : null;

  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState<MapCompanyCode | 'ALL'>(
    lockedMapCompany ?? 'ALL'
  );
  const effectiveCompanyFilter: MapCompanyCode | 'ALL' =
    lockedMapCompany ?? selectedCompanyFilter;

  useEffect(() => {
    setSelectedCompanyFilter(lockedMapCompany ?? 'ALL');
  }, [lockedMapCompany]);

  const [selectedProvinceId, setSelectedProvinceId] = useState<string | null>(null);
  const [drilledProvinceId, setDrilledProvinceId] = useState<string | null>(null);
  const [selectedCountyId, setSelectedCountyId] = useState<string | null>(null);
  const [drilledCountyId, setDrilledCountyId] = useState<string | null>(null);
  const [selectedSettlementName, setSelectedSettlementName] = useState<string | null>(null);
  const [hoveredProvinceId, setHoveredProvinceId] = useState<string | null>(null);
  const [hoveredCountyId, setHoveredCountyId] = useState<string | null>(null);
  const [hoveredSettlementName, setHoveredSettlementName] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [panelGroupingMode, setPanelGroupingMode] = useState<'city' | 'company'>('city');
  const [settlementTypeFilter, setSettlementTypeFilter] = useState<'all' | 'city' | 'village'>('all');
  const [showAllProvinceCities, setShowAllProvinceCities] = useState<boolean>(false);

  // Neighboring countries & Energy Export/Import overlay state
  const [showTradeOverlay, setShowTradeOverlay] = useState<boolean>(true);
  const [tradeDirectionFilter, setTradeDirectionFilter] = useState<'ALL' | 'export' | 'import_swap'>('ALL');
  const [tradeCommodityFilter, setTradeCommodityFilter] = useState<'ALL' | EnergyCommodityCode>('ALL');
  const [hoveredCorridor, setHoveredCorridor] = useState<EnergyTradeCorridor | null>(null);
  const [hoveredNeighbor, setHoveredNeighbor] = useState<NeighborCountryItem | null>(null);

  // Interactive zoom & pan state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  const visibleTradeCorridors = useMemo(() => {
    if (!showTradeOverlay) return [];
    return ENERGY_TRADE_CORRIDORS.filter(c => {
      if (tradeDirectionFilter === 'export' && c.direction !== 'export') return false;
      if (tradeDirectionFilter === 'import_swap' && c.direction === 'export') return false;
      if (tradeCommodityFilter !== 'ALL' && c.commodity !== tradeCommodityFilter) return false;
      return true;
    });
  }, [showTradeOverlay, tradeDirectionFilter, tradeCommodityFilter]);

  // Build national SVG map model from @msameim181/iran-map-core
  const mapModel = useMemo(() => {
    return buildMapModel(
      {
        showIslands: true,
        showWater: true,
        capitalMarkers: 'none',
        showLabels: false
      },
      standardProvinceCatalogs
    );
  }, []);

  // Build province county-level drilldown SVG map model when a province is double-clicked/opened
  const drilledMapModel = useMemo(() => {
    if (!drilledProvinceId) return null;
    return buildMapModel(
      {
        mode: 'county',
        focusProvince: drilledProvinceId,
        focusPadding: 14,
        showIslands: true,
        showWater: true,
        capitalMarkers: 'county',
        showLabels: false
      },
      standardCatalogs
    );
  }, [drilledProvinceId]);

  const countyCapitalByAreaId = useMemo(() => {
    const map = new Map<string, (typeof countyCapitalMarkers)[number]>();
    for (const cap of countyCapitalMarkers) {
      if (!map.has(cap.areaId)) {
        map.set(cap.areaId, cap);
      }
    }
    return map;
  }, []);

  const selectProvince = (provinceId: string | null) => {
    setSelectedProvinceId(provinceId);
    setSelectedCountyId(null);
    setDrilledCountyId(null);
    setSelectedSettlementName(null);
    setHoveredCountyId(null);
    setHoveredSettlementName(null);
    setShowAllProvinceCities(false);
    if (!provinceId) {
      setDrilledProvinceId(null);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else if (drilledProvinceId) {
      setDrilledProvinceId(provinceId);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  };

  const enterProvinceDrilldown = (provinceId: string) => {
    setSelectedProvinceId(provinceId);
    setDrilledProvinceId(provinceId);
    setSelectedCountyId(null);
    setDrilledCountyId(null);
    setSelectedSettlementName(null);
    setHoveredProvinceId(null);
    setHoveredCountyId(null);
    setHoveredSettlementName(null);
    setHoveredCorridor(null);
    setHoveredNeighbor(null);
    setShowAllProvinceCities(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const exitProvinceDrilldown = () => {
    setDrilledProvinceId(null);
    setSelectedCountyId(null);
    setDrilledCountyId(null);
    setSelectedSettlementName(null);
    setHoveredCountyId(null);
    setHoveredSettlementName(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const enterCountyDrilldown = (countyId: string) => {
    const countyBoundary = countyBoundaries.find(c => c.id === countyId);
    const parentProvId = countyBoundary?.provinceId || drilledProvinceId || selectedProvinceId;
    if (parentProvId) {
      setSelectedProvinceId(parentProvId);
      setDrilledProvinceId(parentProvId);
    }
    setSelectedCountyId(countyId);
    setDrilledCountyId(countyId);
    setSelectedSettlementName(null);
    setHoveredCountyId(null);
    setHoveredSettlementName(null);
    setSettlementTypeFilter('all');
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const exitCountyDrilldown = () => {
    setDrilledCountyId(null);
    setSelectedSettlementName(null);
    setHoveredSettlementName(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Scoped positions from the HR system to cross-reference live positions per province
  const scopedSystemPositions = useMemo(() => {
    if (currentUser.role === 'manager' && currentUser.company) {
      return positions.filter(p => p.company === currentUser.company);
    }
    return positions;
  }, [positions, currentUser]);

  const provinceSystemCounts = useMemo(() => {
    const map = new Map<string, { total: number; vacant: number; byCompany: Record<MapCompanyCode, number> }>();
    for (const pos of scopedSystemPositions) {
      const normProv = normalizeProvinceName(pos.province);
      if (!normProv) continue;
      if (!map.has(normProv)) {
        map.set(normProv, {
          total: 0,
          vacant: 0,
          byCompany: { NIOC: 0, NIGC: 0, NIORDC: 0, NPC: 0 }
        });
      }
      const entry = map.get(normProv)!;
      entry.total += 1;
      if (pos.occupancyStatus === 'بلاتصدی') entry.vacant += 1;
      if (pos.company !== 'HQ' && pos.company !== 'INDEP' && entry.byCompany[pos.company] !== undefined) {
        entry.byCompany[pos.company] += 1;
      }
    }
    return map;
  }, [scopedSystemPositions]);

  // National stats for the 4 companies
  const nationalStats = useMemo(() => {
    const stats: Record<MapCompanyCode, { provincesCount: number; facilitiesCount: number }> = {
      NIOC: { provincesCount: 0, facilitiesCount: 0 },
      NIGC: { provincesCount: 0, facilitiesCount: 0 },
      NIORDC: { provincesCount: 0, facilitiesCount: 0 },
      NPC: { provincesCount: 0, facilitiesCount: 0 }
    };

    for (const prov of PROVINCE_OIL_FACILITIES) {
      for (const comp of MAP_COMPANY_ORDER) {
        const list = prov.facilities[comp] || [];
        if (list.length > 0) {
          stats[comp].provincesCount += 1;
          stats[comp].facilitiesCount += list.length;
        }
      }
    }
    return stats;
  }, []);

  const selectedProvinceData: ProvinceOilFacilities | null = selectedProvinceId
    ? FACILITIES_BY_MAP_ID.get(selectedProvinceId) || null
    : null;

  const drilledProvinceData: ProvinceOilFacilities | null = drilledProvinceId
    ? FACILITIES_BY_MAP_ID.get(drilledProvinceId) || null
    : null;

  const hoveredProvinceData: ProvinceOilFacilities | null = hoveredProvinceId
    ? FACILITIES_BY_MAP_ID.get(hoveredProvinceId) || null
    : null;

  // Counties & official cities for the active/selected province
  const activeProvinceCounties = useMemo(() => {
    const targetProvId = drilledProvinceId || selectedProvinceId;
    if (!targetProvId) return [];
    return countyBoundaries
      .filter(c => c.provinceId === targetProvId)
      .slice()
      .sort((a, b) => a.faName.localeCompare(b.faName, 'fa'));
  }, [drilledProvinceId, selectedProvinceId]);

  const activeProvinceOfficialCities = useMemo(() => {
    const prov = drilledProvinceData || selectedProvinceData;
    if (!prov) return [];
    const norm = normalizeProvinceName(prov.appProvinceName);
    return IRAN_PROVINCES_CITIES[norm] || [];
  }, [drilledProvinceData, selectedProvinceData]);

  // Map each county ID in the active province to its facilities (respecting selectedCompanyFilter)
  const countyFacilityIndex = useMemo(() => {
    const prov = drilledProvinceData || selectedProvinceData;
    const map = new Map<
      string,
      {
        totalCount: number;
        byCompany: Record<MapCompanyCode, OilFacilityItem[]>;
        items: { companyCode: MapCompanyCode; facility: OilFacilityItem }[];
      }
    >();
    if (!prov || activeProvinceCounties.length === 0) return map;

    for (const county of activeProvinceCounties) {
      map.set(county.id, {
        totalCount: 0,
        byCompany: { NIOC: [], NIGC: [], NIORDC: [], NPC: [] },
        items: []
      });
    }

    for (const code of MAP_COMPANY_ORDER) {
      if (effectiveCompanyFilter !== 'ALL' && effectiveCompanyFilter !== code) continue;
      for (const fac of prov.facilities[code] || []) {
        const matchedCountyIds = matchFacilityCitiesToCounties(fac.city, activeProvinceCounties);
        for (const countyId of matchedCountyIds) {
          const entry = map.get(countyId);
          if (!entry) continue;
          entry.totalCount += 1;
          entry.byCompany[code].push(fac);
          entry.items.push({ companyCode: code, facility: fac });
        }
      }
    }

    return map;
  }, [drilledProvinceData, selectedProvinceData, activeProvinceCounties, effectiveCompanyFilter]);

  const selectedCountyObj = useMemo(
    () => activeProvinceCounties.find(c => c.id === selectedCountyId) || null,
    [activeProvinceCounties, selectedCountyId]
  );

  const hoveredCountyObj = useMemo(
    () => activeProvinceCounties.find(c => c.id === hoveredCountyId) || null,
    [activeProvinceCounties, hoveredCountyId]
  );

  const drilledCountyObj = useMemo(
    () => (drilledCountyId ? activeProvinceCounties.find(c => c.id === drilledCountyId) || null : null),
    [activeProvinceCounties, drilledCountyId]
  );

  // Build County-level Zoomed ViewBox & Cities/Villages with Stationed Facilities (Level 3)
  const drilledCountyDetails = useMemo(() => {
    if (!drilledMapModel || !drilledCountyObj || !drilledProvinceData) return null;

    const countyBoundary = drilledMapModel.areas.find(a => a.id === drilledCountyObj.id);
    if (!countyBoundary) return null;

    const countyIslands = drilledMapModel.islands.filter(isl => isl.countyId === drilledCountyObj.id);
    const viewBox = getPathBounds(
      [countyBoundary.path, ...countyIslands.map(i => i.path)],
      7
    );
    const [, , vw, vh] = viewBox.split(' ').map(Number);
    const mapScale = Math.max(0.05, Math.min(0.85, Math.max(vw / 560, vh / 460)));

    const settlements = getCountySettlements(
      drilledProvinceData.appProvinceName,
      drilledCountyObj.id,
      drilledCountyObj.faName
    );

    // Facilities belonging to this county (filtered by active company)
    const countyFacilities = countyFacilityIndex.get(drilledCountyObj.id)?.items || [];

    // Attach facilities to each settlement (city or village)
    const facilityMap = new Map<string, { companyCode: MapCompanyCode; facility: OilFacilityItem }[]>();
    settlements.forEach(s => facilityMap.set(s.name, []));

    for (const item of countyFacilities) {
      const matchedNames = matchFacilityToCountySettlements(
        item.facility,
        item.companyCode,
        settlements,
        drilledCountyObj.faName
      );
      for (const sName of matchedNames) {
        facilityMap.get(sName)?.push(item);
      }
    }

    // Place each city & village deterministically inside the county polygon (or its matching island)
    const rings = getPathRings(countyBoundary.path);
    const [bx, by, bw, bh] = getPathBounds([countyBoundary.path], 0).split(' ').map(Number);
    const capMarker = countyCapitalByAreaId.get(drilledCountyObj.id);
    const fallbackCx = bx + bw / 2;
    const fallbackCy = by + bh / 2;
    const capX =
      capMarker && isPointInRings(capMarker.x, capMarker.y, rings) ? capMarker.x : fallbackCx;
    const capY =
      capMarker && isPointInRings(capMarker.x, capMarker.y, rings) ? capMarker.y : fallbackCy;

    // Collect valid interior points inside the county polygon
    const candidatePoints: Array<{ x: number; y: number }> = [];
    for (let gy = 1; gy <= 11; gy++) {
      for (let gx = 1; gx <= 11; gx++) {
        const px = bx + (bw * gx) / 12;
        const py = by + (bh * gy) / 12;
        if (isPointInRings(px, py, rings)) {
          candidatePoints.push({ x: px, y: py });
        }
      }
    }
    if (candidatePoints.length < settlements.length) {
      for (let gy = 1; gy <= 19; gy++) {
        for (let gx = 1; gx <= 19; gx++) {
          const px = bx + (bw * gx) / 20;
          const py = by + (bh * gy) / 20;
          if (isPointInRings(px, py, rings)) {
            candidatePoints.push({ x: px, y: py });
          }
        }
      }
    }

    const placedPoints: Array<{ x: number; y: number }> = [];
    const placed: PlacedCountySettlement[] = [];

    // Sort so capital is placed first, then settlements with facilities, then remaining cities/villages
    const ordered = [...settlements].sort((a, b) => {
      if (a.isCapital && !b.isCapital) return -1;
      if (!a.isCapital && b.isCapital) return 1;
      const aFac = facilityMap.get(a.name)?.length || 0;
      const bFac = facilityMap.get(b.name)?.length || 0;
      if (aFac !== bFac) return bFac - aFac;
      if (a.type !== b.type) return a.type === 'city' ? -1 : 1;
      return 0;
    });

    for (let idx = 0; idx < ordered.length; idx++) {
      const s = ordered[idx];
      const normS = normalizeGeoTitle(s.name).replace(/^جزیره\s+/, '');
      const matchingIsland = countyIslands.find(isl => {
        const normIsl = normalizeGeoTitle(isl.faName);
        return (
          normS === normIsl ||
          normS.includes(normIsl) ||
          (normIsl === 'خارگ' && normS.includes('خارک'))
        );
      });

      let px = capX;
      let py = capY;

      if (matchingIsland) {
        px = matchingIsland.labelX;
        py = matchingIsland.labelY;
      } else if (s.isCapital) {
        px = capX;
        py = capY;
      } else if (candidatePoints.length > 0) {
        let bestPt = candidatePoints[0];
        let bestScore = -Infinity;
        for (const cand of candidatePoints) {
          let minD = Infinity;
          for (const prev of placedPoints) {
            const d = Math.hypot(cand.x - prev.x, cand.y - prev.y);
            if (d < minD) minD = d;
          }
          // Slightly favor points reasonably spread without hugging extreme border corners
          const distFromCenter = Math.hypot(cand.x - capX, cand.y - capY);
          const score = minD - distFromCenter * 0.08;
          if (score > bestScore) {
            bestScore = score;
            bestPt = cand;
          }
        }
        px = bestPt.x;
        py = bestPt.y;
      } else {
        // Fallback radial ring inside tiny polygon if candidate grid found 0 points
        const angle = ((idx * 137.5) * Math.PI) / 180;
        const rX = Math.max(1.2, bw * 0.22);
        const rY = Math.max(1.2, bh * 0.22);
        px = capX + Math.cos(angle) * rX;
        py = capY + Math.sin(angle) * rY;
      }

      placedPoints.push({ x: px, y: py });
      placed.push({
        ...s,
        x: px,
        y: py,
        facilities: facilityMap.get(s.name) || []
      });
    }

    return {
      countyBoundary,
      countyIslands,
      viewBox,
      mapScale,
      settlements,
      placedSettlements: placed,
      citiesCount: settlements.filter(s => s.type === 'city').length,
      villagesCount: settlements.filter(s => s.type === 'village').length
    };
  }, [
    drilledMapModel,
    drilledCountyObj,
    drilledProvinceData,
    countyFacilityIndex,
    countyCapitalByAreaId
  ]);

  const hoveredSettlementObj = useMemo(() => {
    if (!drilledCountyDetails || !hoveredSettlementName) return null;
    return (
      drilledCountyDetails.placedSettlements.find(s => s.name === hoveredSettlementName) || null
    );
  }, [drilledCountyDetails, hoveredSettlementName]);

  const selectedSettlementObj = useMemo(() => {
    if (!drilledCountyDetails || !selectedSettlementName) return null;
    return (
      drilledCountyDetails.placedSettlements.find(s => s.name === selectedSettlementName) || null
    );
  }, [drilledCountyDetails, selectedSettlementName]);

  // City-grouped facilities for the side panel (filtered by selectedCountyId & selectedCompanyFilter)
  const cityFacilitiesGroups = useMemo(() => {
    if (!selectedProvinceData) return [];

    const cityMap = new Map<
      string,
      {
        cityLabel: string;
        matchedCountyIds: string[];
        items: { companyCode: MapCompanyCode; facility: OilFacilityItem }[];
      }
    >();

    for (const code of MAP_COMPANY_ORDER) {
      if (effectiveCompanyFilter !== 'ALL' && effectiveCompanyFilter !== code) continue;
      for (const fac of selectedProvinceData.facilities[code] || []) {
        const matchedCountyIds = matchFacilityCitiesToCounties(fac.city, activeProvinceCounties);
        if (selectedCountyId && !matchedCountyIds.includes(selectedCountyId)) continue;

        const cityKey = normalizeGeoTitle(fac.city) || selectedProvinceData.capital;
        if (!cityMap.has(cityKey)) {
          cityMap.set(cityKey, {
            cityLabel: fac.city,
            matchedCountyIds,
            items: []
          });
        }
        cityMap.get(cityKey)!.items.push({ companyCode: code, facility: fac });
      }
    }

    return Array.from(cityMap.values()).sort((a, b) => b.items.length - a.items.length);
  }, [selectedProvinceData, effectiveCompanyFilter, selectedCountyId, activeProvinceCounties]);

  // Determine which companies are active in a province given the active filter
  const getProvinceActiveCompanies = (provData?: ProvinceOilFacilities | null): MapCompanyCode[] => {
    if (!provData) return [];
    return MAP_COMPANY_ORDER.filter(code => {
      if (effectiveCompanyFilter !== 'ALL' && code !== effectiveCompanyFilter) return false;
      return (provData.facilities[code]?.length || 0) > 0;
    });
  };

  const getProvinceFillColor = (mapId: string, isSelected: boolean, isHovered: boolean) => {
    const data = FACILITIES_BY_MAP_ID.get(mapId);
    const activeCompanies = getProvinceActiveCompanies(data);

    if (isSelected) {
      if (effectiveCompanyFilter !== 'ALL') {
        return MAP_COMPANIES[effectiveCompanyFilter].bgHex;
      }
      return '#fef3c7';
    }

    if (activeCompanies.length === 0) {
      return isHovered ? '#e2e8f0' : '#f1f5f9';
    }

    if (effectiveCompanyFilter !== 'ALL') {
      const count = data?.facilities[effectiveCompanyFilter]?.length || 0;
      if (effectiveCompanyFilter === 'NIOC') {
        return count >= 3 ? '#fde68a' : count >= 2 ? '#fef3c7' : '#fffbeb';
      }
      if (effectiveCompanyFilter === 'NIGC') {
        return count >= 3 ? '#bfdbfe' : count >= 2 ? '#dbeafe' : '#eff6ff';
      }
      if (effectiveCompanyFilter === 'NIORDC') {
        return count >= 3 ? '#fecaca' : count >= 2 ? '#fee2e2' : '#fef2f2';
      }
      if (effectiveCompanyFilter === 'NPC') {
        return count >= 2 ? '#a7f3d0' : '#d1fae5';
      }
    }

    // All companies view: subtle tint based on total petroleum hub density
    if (isHovered) return '#e0f2fe';
    if (activeCompanies.length === 4) return '#f8fafc';
    if (activeCompanies.length === 3) return '#f8fafc';
    return '#f1f5f9';
  };

  const handleZoomIn = () => {
    setZoom(z => Math.min(2.8, Number((z + 0.35).toFixed(2))));
  };

  const handleZoomOut = () => {
    setZoom(z => {
      const next = Math.max(1, Number((z - 0.35).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedProvinceId(null);
    setDrilledProvinceId(null);
    setSelectedCountyId(null);
    setDrilledCountyId(null);
    setSelectedSettlementName(null);
    setHoveredCountyId(null);
    setHoveredSettlementName(null);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mapContainerRef.current) {
      const rect = mapContainerRef.current.getBoundingClientRect();
      setHoverPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    }
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const maxPan = (zoom - 1) * 320;
    setPan({
      x: Math.max(-maxPan, Math.min(maxPan, dragStartRef.current.panX + dx)),
      y: Math.max(-maxPan, Math.min(maxPan, dragStartRef.current.panY + dy))
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleViewProvincePositions = (prov: ProvinceOilFacilities) => {
    setFilterProvince(prov.appProvinceName);
    if (effectiveCompanyFilter !== 'ALL' && isDeputy) {
      setSelectedCompanyTab(effectiveCompanyFilter);
    }
    onClose();
  };

  const emblemScale = 1 / Math.pow(zoom, 0.45);

  const quickHubProvinces = ['khuzestan', 'bushehr', 'tehran', 'hormozgan', 'fars', 'isfahan', 'ilam', 'kermanshah', 'markazi', 'razaviKhorasan'];

  return (
    <div className="space-y-4">
      {/* Compact Filter Bar so the Iran Map renders immediately at top */}
      <div className="bg-white rounded-xl border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {lockedMapCompany ? (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg border border-slate-200 text-xs font-bold text-slate-900">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: MAP_COMPANIES[lockedMapCompany].accentHex }}
            />
            <span>{MAP_COMPANIES[lockedMapCompany].fullTitle}</span>
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200">
              محدوده شرکت محل خدمت
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCompanyFilter('ALL')}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                effectiveCompanyFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              همه شرکت‌ها ({toPersianDigits(4)})
            </button>
            {MAP_COMPANY_ORDER.map(code => {
              const meta = MAP_COMPANIES[code];
              const isActive = effectiveCompanyFilter === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setSelectedCompanyFilter(isActive ? 'ALL' : code)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-300'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: meta.accentHex }}
                  />
                  <span>{meta.shortTitle}</span>
                </button>
              );
            })}
          </div>
        )}

        <select
          aria-label="انتخاب سریع استان"
          value={selectedProvinceId || ''}
          onChange={(e) => selectProvince(e.target.value || null)}
          className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
        >
          <option value="">انتخاب سریع استان...</option>
          {PROVINCE_OIL_FACILITIES.slice()
            .sort((a, b) => a.faName.localeCompare(b.faName, 'fa'))
            .map(p => (
              <option key={p.mapId} value={p.mapId}>
                {p.faName}
              </option>
            ))}
        </select>
      </div>

      {/* Main Stage: Iran Map First (8 cols) + Province Facilities Inspector (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left/Right Dominant Stage: Interactive Map of Iran */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
          {/* Map Canvas Header Strip */}
          <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                {drilledProvinceData && drilledCountyDetails && drilledCountyObj ? (
                  <>
                    <button
                      type="button"
                      onClick={exitProvinceDrilldown}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>نقشه کل کشور</span>
                    </button>
                    <button
                      type="button"
                      onClick={exitCountyDrilldown}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white text-slate-800 border border-slate-300 text-[11px] font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <span>استان {drilledProvinceData.faName}</span>
                    </button>
                    <span className="font-bold text-slate-900">
                      شهرستان {drilledCountyObj.faName} ({toPersianDigits(drilledCountyDetails.citiesCount)} شهر · {toPersianDigits(drilledCountyDetails.villagesCount)} روستا)
                    </span>
                    {selectedSettlementObj && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-bold">
                        <span>
                          {selectedSettlementObj.type === 'village' ? 'روستای' : 'شهر'}{' '}
                          {selectedSettlementObj.name}
                        </span>
                      </span>
                    )}
                  </>
                ) : drilledProvinceData ? (
                  <>
                    <button
                      type="button"
                      onClick={exitProvinceDrilldown}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>بازگشت به نقشه کل کشور</span>
                    </button>
                    <span className="font-bold text-slate-900">
                      تقسیمات کشوری استان {drilledProvinceData.faName} ({toPersianDigits(activeProvinceCounties.length)} شهرستان)
                    </span>
                    {selectedCountyObj && (
                      <button
                        type="button"
                        onClick={() => enterCountyDrilldown(selectedCountyObj.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 text-amber-900 border border-amber-300 text-[11px] font-bold hover:bg-amber-100 transition-colors cursor-pointer"
                      >
                        <MapPin className="w-3 h-3 text-amber-700" />
                        <span>مشاهده شهرها و روستاهای {selectedCountyObj.faName}</span>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <span className="font-bold text-slate-900">نقشه جغرافیایی استان‌های کشور</span>
                    {selectedProvinceData && (
                      <button
                        type="button"
                        onClick={() => enterProvinceDrilldown(selectedProvinceData.mapId)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 text-amber-900 border border-amber-300 text-[11px] font-bold hover:bg-amber-100 transition-colors cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5 text-amber-700" />
                        <span>مشاهده شهرستان‌ها و شهرهای {selectedProvinceData.faName}</span>
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowTradeOverlay(prev => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    showTradeOverlay
                      ? 'bg-slate-900 text-amber-300 border-slate-900 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Globe2 className="w-3.5 h-3.5" />
                  <span>همسایگان و صادرات/واردات</span>
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  title="بزرگ‌نمایی نقشه"
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= 1}
                  title="کوچک‌نمایی نقشه"
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  title="بازنشانی نمای نقشه"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">بازنشانی</span>
                </button>
              </div>
            </div>

            {showTradeOverlay && (
              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2 flex-wrap text-[11px]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 font-bold text-slate-700 ml-1">
                    <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500" />
                    <span>مبادلات انرژی:</span>
                  </span>
                  {(
                    [
                      { id: 'ALL', label: 'همه مسیرها' },
                      { id: 'export', label: 'فقط صادرات ↗' },
                      { id: 'import_swap', label: 'فقط واردات / سوآپ ↙' }
                    ] as const
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTradeDirectionFilter(opt.id)}
                      className={`px-2 py-0.5 rounded-md border font-semibold transition-colors cursor-pointer ${
                        tradeDirectionFilter === opt.id
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setTradeCommodityFilter('ALL')}
                    className={`px-2 py-0.5 rounded-md border font-semibold transition-colors cursor-pointer ${
                      tradeCommodityFilter === 'ALL'
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    همه کالاها
                  </button>
                  {ENERGY_COMMODITY_ORDER.map(code => {
                    const meta = ENERGY_COMMODITY_META[code];
                    const isActive = tradeCommodityFilter === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setTradeCommodityFilter(prev => (prev === code ? 'ALL' : code))}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-white text-slate-900 border-slate-900 ring-1 ring-slate-900/20 shadow-xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: meta.colorHex }}
                        />
                        <span>{meta.faName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Interactive SVG Map Viewport */}
          <div
            ref={mapContainerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={() => {
              handleMouseUp();
              setHoveredProvinceId(null);
              setHoveredCountyId(null);
              setHoveredSettlementName(null);
              setHoveredCorridor(null);
              setHoveredNeighbor(null);
            }}
            className={`relative flex-1 min-h-[500px] sm:min-h-[600px] bg-gradient-to-b from-sky-50/60 via-slate-50 to-sky-50/40 overflow-hidden select-none ${
              zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
            }`}
          >
            {/* Subtle Drilldown Hint Pill */}
            <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 bg-white/90 backdrop-blur-xs border border-slate-200/90 rounded-lg px-2.5 py-1 text-[10.5px] font-medium text-slate-600 shadow-xs">
              {drilledCountyDetails
                ? '● شهر · ◆ روستا · کلیک روی هر نقطه: نمایش تاسیسات مستقر در شهر یا روستا'
                : drilledProvinceData
                ? 'کلیک: انتخاب شهرستان · دوبار کلیک: نمایش شهرها، روستاها و تاسیسات شهرستان'
                : 'کلیک: انتخاب استان · دوبار کلیک: نمایش شهرستان‌ها و شهرهای استان'}
            </div>

            <div
              className="w-full h-full flex items-center justify-center transition-transform duration-150 ease-out"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center'
              }}
            >
              <svg
                viewBox={
                  drilledCountyDetails
                    ? drilledCountyDetails.viewBox
                    : drilledMapModel
                    ? drilledMapModel.viewBox
                    : showTradeOverlay
                    ? '-125 -72 1255 965'
                    : mapModel.viewBox
                }
                role="group"
                aria-label={
                  drilledCountyDetails && drilledCountyObj
                    ? `نقشه شهرها، روستاها و تاسیسات شهرستان ${drilledCountyObj.faName}`
                    : drilledProvinceData
                    ? `نقشه شهرستان‌ها و تاسیسات استان ${drilledProvinceData.faName}`
                    : 'نقشه تاسیسات صنعت نفت ایران، کشورهای همسایه و مسیرهای صادرات و واردات انرژی'
                }
                className="w-full h-full max-h-[680px]"
              >
                <defs>
                  <filter id="emblem-shadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="0.8" stdDeviation="0.9" floodColor="#0f172a" floodOpacity="0.28" />
                  </filter>
                  <filter id="selected-prov-glow" x="-5%" y="-5%" width="110%" height="110%">
                    <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" floodColor="#0f172a" floodOpacity="0.18" />
                  </filter>
                  {ENERGY_COMMODITY_ORDER.map(code => {
                    const meta = ENERGY_COMMODITY_META[code];
                    return (
                      <marker
                        key={code}
                        id={`arrow-${code}`}
                        viewBox="0 0 10 10"
                        refX="7.5"
                        refY="5"
                        markerWidth="5.5"
                        markerHeight="5.5"
                        orient="auto"
                      >
                        <path d="M 0 1 L 8.5 5 L 0 9 z" fill={meta.colorHex} />
                      </marker>
                    );
                  })}
                </defs>

                {drilledMapModel && drilledCountyDetails && drilledCountyObj ? (
                  <>
                    {/* Water Bodies near the focused county */}
                    <g aria-hidden="true">
                      {drilledMapModel.waterBodies.map(water => (
                        <path
                          key={`county-water-${water.id}`}
                          d={water.path}
                          fill="#bae6fd"
                          fillOpacity="0.5"
                          stroke="#7dd3fc"
                          strokeWidth={0.85 * drilledCountyDetails.mapScale}
                        />
                      ))}
                    </g>

                    {/* Neighboring counties dimmed for geographic context */}
                    <g>
                      {drilledMapModel.areas.map(county => {
                        const isTarget = county.id === drilledCountyObj.id;
                        if (isTarget) return null;
                        return (
                          <path
                            key={`ctx-${county.id}`}
                            d={county.path}
                            fill="#f1f5f9"
                            fillOpacity="0.82"
                            stroke="#cbd5e1"
                            strokeWidth={0.7 * drilledCountyDetails.mapScale}
                            className="cursor-pointer hover:fill-slate-200/80 transition-colors"
                            onDoubleClick={() => enterCountyDrilldown(county.id)}
                          />
                        );
                      })}
                    </g>

                    {/* Highlighted target county boundary */}
                    <path
                      d={drilledCountyDetails.countyBoundary.path}
                      fill="#fffbeb"
                      stroke="#0f172a"
                      strokeWidth={(1.85 * drilledCountyDetails.mapScale) / Math.sqrt(zoom)}
                      strokeLinejoin="round"
                      filter="url(#selected-prov-glow)"
                    />

                    {/* County islands (e.g. Khark, Kish, Lavan, Sirri, Qeshm, Hormuz) */}
                    <g>
                      {drilledCountyDetails.countyIslands.map(island => (
                        <path
                          key={`county-island-${island.id}`}
                          d={island.path}
                          fill="#fde68a"
                          stroke="#334155"
                          strokeWidth={0.9 * drilledCountyDetails.mapScale}
                        />
                      ))}
                    </g>

                    {/* Cities & Villages inside the County + Stationed Facilities Emblems */}
                    <g>
                      {drilledCountyDetails.placedSettlements.map(settlement => {
                        const isSelected = selectedSettlementName === settlement.name;
                        const isHovered = hoveredSettlementName === settlement.name;
                        const sScale = drilledCountyDetails.mapScale * emblemScale;

                        // Aggregate facilities by company at this specific city or village
                        const byCompany: Record<MapCompanyCode, OilFacilityItem[]> = {
                          NIOC: [],
                          NIGC: [],
                          NIORDC: [],
                          NPC: []
                        };
                        settlement.facilities.forEach(item => {
                          byCompany[item.companyCode].push(item.facility);
                        });
                        const activeCompanies = MAP_COMPANY_ORDER.filter(
                          code => byCompany[code].length > 0
                        );

                        const step = 11.4;
                        const totalWidth = (activeCompanies.length - 1) * step;

                        return (
                          <g
                            key={`${settlement.type}-${settlement.name}`}
                            transform={`translate(${settlement.x}, ${settlement.y}) scale(${sScale})`}
                            className="cursor-pointer"
                            role="button"
                            tabIndex={0}
                            aria-label={`${settlement.type === 'village' ? 'روستا' : 'شهر'} ${settlement.name}`}
                            onClick={e => {
                              e.stopPropagation();
                              setSelectedSettlementName(prev =>
                                prev === settlement.name ? null : settlement.name
                              );
                            }}
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedSettlementName(prev =>
                                  prev === settlement.name ? null : settlement.name
                                );
                              }
                            }}
                            onMouseEnter={() => setHoveredSettlementName(settlement.name)}
                            onMouseLeave={() => setHoveredSettlementName(null)}
                          >
                            {/* Invisible generous hit area */}
                            <circle cx={0} cy={0} r={8.5} fill="transparent" />

                            {/* Active selection halo */}
                            {(isSelected || isHovered) && (
                              <circle
                                cx={0}
                                cy={0}
                                r={5.2}
                                fill={isSelected ? '#f59e0b' : '#3b82f6'}
                                fillOpacity="0.24"
                              />
                            )}

                            {/* Distinct symbol: Circle for City, Diamond for Village */}
                            {settlement.type === 'city' ? (
                              <circle
                                cx={0}
                                cy={0}
                                r={settlement.isCapital ? 3.2 : 2.4}
                                fill={
                                  isSelected
                                    ? '#d97706'
                                    : settlement.isCapital
                                    ? '#0f172a'
                                    : '#2563eb'
                                }
                                stroke="#ffffff"
                                strokeWidth="1"
                              />
                            ) : (
                              <rect
                                x={-2.1}
                                y={-2.1}
                                width={4.2}
                                height={4.2}
                                rx={0.6}
                                transform="rotate(45)"
                                fill={isSelected ? '#d97706' : '#059669'}
                                stroke="#ffffff"
                                strokeWidth="0.95"
                              />
                            )}

                            {/* Settlement Name */}
                            <text
                              x={0}
                              y={-4.8}
                              textAnchor="middle"
                              fontSize={
                                isSelected || settlement.isCapital
                                  ? '8.4'
                                  : settlement.type === 'city'
                                  ? '7.5'
                                  : '6.8'
                              }
                              fontWeight={
                                isSelected || settlement.isCapital || activeCompanies.length > 0
                                  ? '800'
                                  : '600'
                              }
                              fill={
                                isSelected
                                  ? '#92400e'
                                  : settlement.type === 'village'
                                  ? '#065f46'
                                  : '#0f172a'
                              }
                              stroke="#ffffff"
                              strokeWidth="2.3"
                              paintOrder="stroke"
                              strokeLinejoin="round"
                            >
                              {settlement.type === 'village'
                                ? `${settlement.name} (روستا)`
                                : settlement.name}
                            </text>

                            {/* Company Emblems for Facilities Stationed in This City or Village */}
                            {activeCompanies.map((code, idx) => {
                              const meta = MAP_COMPANIES[code];
                              const count = byCompany[code].length;
                              const bx = idx * step - totalWidth / 2;
                              const by = 8.4;
                              return (
                                <g
                                  key={code}
                                  transform={`translate(${bx}, ${by})`}
                                  filter="url(#emblem-shadow)"
                                >
                                  <circle
                                    cx={0}
                                    cy={0}
                                    r={4.8}
                                    fill={meta.accentHex}
                                    stroke="#ffffff"
                                    strokeWidth="1.15"
                                  />
                                  <CompanyMapGlyph code={code} />
                                  {count > 1 && (
                                    <g transform="translate(3.7, -3.7)">
                                      <circle
                                        cx={0}
                                        cy={0}
                                        r={2.5}
                                        fill="#0f172a"
                                        stroke="#ffffff"
                                        strokeWidth="0.6"
                                      />
                                      <text
                                        x={0}
                                        y={0.9}
                                        textAnchor="middle"
                                        fontSize="3.5"
                                        fontWeight="800"
                                        fill="#ffffff"
                                      >
                                        {toPersianDigits(count)}
                                      </text>
                                    </g>
                                  )}
                                </g>
                              );
                            })}
                          </g>
                        );
                      })}
                    </g>
                  </>
                ) : drilledMapModel ? (
                  <>
                    {/* Water Bodies near focused province */}
                    <g aria-hidden="true">
                      {drilledMapModel.waterBodies.map(water => (
                        <path
                          key={`drilled-water-${water.id}`}
                          d={water.path}
                          fill="#bae6fd"
                          fillOpacity="0.45"
                          stroke="#7dd3fc"
                          strokeWidth={0.9 * drilledMapModel.mapScale}
                        />
                      ))}
                    </g>

                    {/* Province silhouette background */}
                    <g aria-hidden="true">
                      {drilledMapModel.landBackgrounds.map(bg => (
                        <path
                          key={`bg-${bg.id}`}
                          d={bg.path}
                          fill="#f1f5f9"
                          stroke="#cbd5e1"
                          strokeWidth={1.2 * drilledMapModel.mapScale}
                        />
                      ))}
                    </g>

                    {/* County Boundaries inside the focused province */}
                    <g>
                      {drilledMapModel.areas.map(county => {
                        const isSelected = selectedCountyId === county.id;
                        const isHovered = hoveredCountyId === county.id;
                        const countyStats = countyFacilityIndex.get(county.id);
                        const hasFacilities = (countyStats?.totalCount || 0) > 0;

                        let fill = isHovered ? '#e2e8f0' : '#f8fafc';
                        if (isSelected) {
                          fill =
                            effectiveCompanyFilter !== 'ALL'
                              ? MAP_COMPANIES[effectiveCompanyFilter].bgHex
                              : '#fef3c7';
                        } else if (hasFacilities) {
                          if (effectiveCompanyFilter !== 'ALL') {
                            fill = isHovered
                              ? MAP_COMPANIES[effectiveCompanyFilter].bgHex
                              : `${MAP_COMPANIES[effectiveCompanyFilter].bgHex}aa`;
                          } else {
                            fill = isHovered ? '#dbeafe' : '#eff6ff';
                          }
                        }

                        const strokeW =
                          (isSelected ? 2 : isHovered ? 1.45 : 0.85) *
                          drilledMapModel.mapScale /
                          Math.sqrt(zoom);

                        return (
                          <path
                            key={county.id}
                            d={county.path}
                            fill={fill}
                            stroke={isSelected ? '#0f172a' : isHovered ? '#334155' : '#94a3b8'}
                            strokeWidth={strokeW}
                            strokeLinejoin="round"
                            filter={isSelected ? 'url(#selected-prov-glow)' : undefined}
                            className="transition-colors duration-150 cursor-pointer outline-none"
                            role="button"
                            tabIndex={0}
                            aria-label={`شهرستان ${county.faName}`}
                            onClick={() =>
                              setSelectedCountyId(prev => (prev === county.id ? null : county.id))
                            }
                            onDoubleClick={() => enterCountyDrilldown(county.id)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedCountyId(prev => (prev === county.id ? null : county.id));
                              }
                            }}
                            onMouseEnter={() => setHoveredCountyId(county.id)}
                            onMouseLeave={() => setHoveredCountyId(null)}
                          />
                        );
                      })}
                    </g>

                    {/* Province Islands in County View */}
                    <g>
                      {drilledMapModel.islands.map(island => {
                        const isCountySelected = selectedCountyId === island.countyId;
                        return (
                          <path
                            key={`drilled-island-${island.id}`}
                            d={island.path}
                            fill={isCountySelected ? '#fde68a' : '#dbeafe'}
                            stroke="#475569"
                            strokeWidth={0.85 * drilledMapModel.mapScale}
                            className="cursor-pointer"
                            onClick={() =>
                              setSelectedCountyId(prev =>
                                prev === island.countyId ? null : island.countyId
                              )
                            }
                            onDoubleClick={() => enterCountyDrilldown(island.countyId)}
                          />
                        );
                      })}
                    </g>

                    {/* County Center Markers, Labels & Company Facility Emblems */}
                    <g style={{ pointerEvents: 'none' }}>
                      {drilledMapModel.areas.map(county => {
                        const cap = countyCapitalByAreaId.get(county.id);
                        let cx = cap?.x;
                        let cy = cap?.y;
                        if (cx === undefined || cy === undefined) {
                          const [bx, by, bw, bh] = getPathBounds([county.path], 0)
                            .split(' ')
                            .map(Number);
                          cx = bx + bw / 2;
                          cy = by + bh / 2;
                        }

                        const countyStats = countyFacilityIndex.get(county.id);
                        const activeCompanies = MAP_COMPANY_ORDER.filter(
                          code => (countyStats?.byCompany[code]?.length || 0) > 0
                        );
                        const isSelected = selectedCountyId === county.id;
                        const markerScale = drilledMapModel.mapScale * emblemScale;

                        const step = 11.6;
                        const totalWidth = (activeCompanies.length - 1) * step;

                        return (
                          <g
                            key={`county-marker-${county.id}`}
                            transform={`translate(${cx}, ${cy}) scale(${markerScale})`}
                          >
                            {/* County center dot */}
                            <circle
                              cx={0}
                              cy={0}
                              r={activeCompanies.length > 0 ? 2.1 : 1.5}
                              fill={isSelected ? '#0f172a' : activeCompanies.length > 0 ? '#1e293b' : '#64748b'}
                              stroke="#ffffff"
                              strokeWidth={0.8}
                            />

                            {/* County / City Persian Name */}
                            <text
                              x={0}
                              y={-4}
                              textAnchor="middle"
                              fontSize={isSelected ? '9' : activeCompanies.length > 0 ? '8' : '6.8'}
                              fontWeight={isSelected || activeCompanies.length > 0 ? '800' : '600'}
                              fill={isSelected ? '#0f172a' : activeCompanies.length > 0 ? '#0f172a' : '#475569'}
                              stroke="#ffffff"
                              strokeWidth="2.4"
                              paintOrder="stroke"
                              strokeLinejoin="round"
                            >
                              {county.faName}
                            </text>

                            {/* Company Emblems on Counties Hosting Facilities */}
                            {activeCompanies.map((code, idx) => {
                              const meta = MAP_COMPANIES[code];
                              const count = countyStats?.byCompany[code]?.length || 0;
                              const bx = idx * step - totalWidth / 2;
                              const by = 8.2;
                              return (
                                <g key={code} transform={`translate(${bx}, ${by})`} filter="url(#emblem-shadow)">
                                  <circle
                                    cx={0}
                                    cy={0}
                                    r={5}
                                    fill={meta.accentHex}
                                    stroke="#ffffff"
                                    strokeWidth="1.2"
                                  />
                                  <CompanyMapGlyph code={code} />
                                  {count > 1 && (
                                    <g transform="translate(3.8, -3.8)">
                                      <circle cx={0} cy={0} r={2.6} fill="#0f172a" stroke="#ffffff" strokeWidth="0.6" />
                                      <text
                                        x={0}
                                        y={0.9}
                                        textAnchor="middle"
                                        fontSize="3.6"
                                        fontWeight="800"
                                        fill="#ffffff"
                                      >
                                        {toPersianDigits(count)}
                                      </text>
                                    </g>
                                  )}
                                </g>
                              );
                            })}
                          </g>
                        );
                      })}
                    </g>
                  </>
                ) : (
                  <>
                {/* Surrounding Neighboring Lands, Sea Continuations & International Dividers */}
                {showTradeOverlay && (
                  <g aria-hidden="true">
                    {/* Subtle surrounding landmass */}
                    <rect x="-125" y="-72" width="1255" height="965" fill="#eef2f6" fillOpacity="0.72" />
                    {/* Caspian Sea northward continuation */}
                    <rect x="241" y="-72" width="266" height="75" fill="#bae6fd" fillOpacity="0.45" />
                    {/* Gulf of Oman / Arabian Sea southeast continuation */}
                    <path
                      d="M 855 752 L 1130 752 L 1130 893 L 895 893 Z"
                      fill="#bae6fd"
                      fillOpacity="0.38"
                    />
                    {/* Dashed international border dividers between neighboring countries */}
                    {INTERNATIONAL_BORDER_DIVIDERS.map((d, idx) => (
                      <path
                        key={idx}
                        d={d}
                        fill="none"
                        stroke="#94a3b8"
                        strokeWidth="1.2"
                        strokeDasharray="5 4"
                        opacity="0.78"
                      />
                    ))}
                  </g>
                )}

                {/* Water Bodies: Caspian Sea, Persian Gulf, Sea of Oman, Strait of Hormuz */}
                <g aria-hidden="true">
                  {mapModel.waterBodies.map(water => (
                    <g key={water.id}>
                      <path
                        d={water.path}
                        fill="#bae6fd"
                        fillOpacity="0.55"
                        stroke="#7dd3fc"
                        strokeWidth="0.9"
                      />
                      {water.showLabel !== false && water.faName && (
                        <text
                          x={water.labelX}
                          y={water.labelY}
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="700"
                          fill="#0369a1"
                          opacity="0.85"
                          style={{ pointerEvents: 'none' }}
                        >
                          {water.faName}
                        </text>
                      )}
                    </g>
                  ))}
                </g>

                {/* Provinces Boundaries */}
                <g>
                  {mapModel.areas.map(area => {
                    const isSelected = selectedProvinceId === area.id;
                    const isHovered = hoveredProvinceId === area.id;
                    const fillColor = getProvinceFillColor(area.id, isSelected, isHovered);

                    return (
                      <path
                        key={area.id}
                        d={area.path}
                        fill={fillColor}
                        stroke={isSelected ? '#0f172a' : isHovered ? '#334155' : '#94a3b8'}
                        strokeWidth={isSelected ? 2 / Math.sqrt(zoom) : isHovered ? 1.5 / Math.sqrt(zoom) : 0.9 / Math.sqrt(zoom)}
                        strokeLinejoin="round"
                        filter={isSelected ? 'url(#selected-prov-glow)' : undefined}
                        className="transition-colors duration-150 cursor-pointer outline-none"
                        role="button"
                        tabIndex={0}
                        aria-label={`استان ${area.faName}`}
                        onClick={() => {
                          setSelectedProvinceId(prev => (prev === area.id ? null : area.id));
                          setSelectedCountyId(null);
                        }}
                        onDoubleClick={() => enterProvinceDrilldown(area.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedProvinceId(prev => (prev === area.id ? null : area.id));
                            setSelectedCountyId(null);
                          }
                        }}
                        onMouseEnter={() => setHoveredProvinceId(area.id)}
                      />
                    );
                  })}
                </g>

                {/* Islands (Persian Gulf islands: Khark, Qeshm, Kish, Lavan, Siri, ...) */}
                <g>
                  {mapModel.islands.map(island => {
                    const labelMeta = FEATURED_ISLAND_LABELS[island.id];
                    const isParentSelected = selectedProvinceId === island.provinceId;
                    return (
                      <g
                        key={island.id}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedProvinceId(island.provinceId);
                          setSelectedCountyId(null);
                        }}
                        onDoubleClick={() => enterProvinceDrilldown(island.provinceId)}
                      >
                        <path
                          d={island.path}
                          fill={isParentSelected ? '#fde68a' : '#e2e8f0'}
                          stroke="#64748b"
                          strokeWidth="0.7"
                        />
                        {labelMeta && (
                          <text
                            x={island.labelX + labelMeta.dx}
                            y={island.labelY + labelMeta.dy}
                            textAnchor="middle"
                            fontSize="7.5"
                            fontWeight="600"
                            fill="#334155"
                            style={{ pointerEvents: 'none' }}
                          >
                            {labelMeta.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>

                {/* Province Labels & 4-Company Facility Emblem Markers directly inside each Province */}
                <g style={{ pointerEvents: 'none' }}>
                  {mapModel.areas.map(area => {
                    const provData = FACILITIES_BY_MAP_ID.get(area.id);
                    const activeCompanies = getProvinceActiveCompanies(provData);
                    const isSelected = selectedProvinceId === area.id;
                    if (area.labelX === undefined || area.labelY === undefined) return null;
                    const offset = provData?.labelOffset || { dx: 0, dy: 0 };
                    const cx = area.labelX + offset.dx;
                    const cy = area.labelY + offset.dy;
                    const useCompactGrid = Boolean(provData?.compactGrid) && activeCompanies.length >= 3;

                    // Compute emblem coordinates relative to (0,0) of marker group
                    const badgePositions = activeCompanies.map((code, idx) => {
                      if (useCompactGrid) {
                        const col = idx % 2;
                        const row = Math.floor(idx / 2);
                        const step = 12.2;
                        return {
                          code,
                          x: (col === 0 ? -step / 2 : step / 2),
                          y: 7.5 + row * step
                        };
                      }
                      const step = 12.6;
                      const totalWidth = (activeCompanies.length - 1) * step;
                      return {
                        code,
                        x: idx * step - totalWidth / 2,
                        y: 8.5
                      };
                    });

                    return (
                      <g
                        key={`markers-${area.id}`}
                        transform={`translate(${cx}, ${cy}) scale(${emblemScale})`}
                      >
                        {/* Province Name with crisp white halo for instant legibility */}
                        <text
                          x={0}
                          y={-2}
                          textAnchor="middle"
                          fontSize={isSelected ? '9.5' : '8.2'}
                          fontWeight={isSelected ? '800' : '700'}
                          fill="#0f172a"
                          stroke="#ffffff"
                          strokeWidth="2.4"
                          paintOrder="stroke"
                          strokeLinejoin="round"
                        >
                          {area.faName}
                        </text>

                        {/* Company Emblem Badges */}
                        {badgePositions.map(({ code, x, y }) => {
                          const meta = MAP_COMPANIES[code];
                          const count = provData?.facilities[code]?.length || 0;
                          return (
                            <g key={code} transform={`translate(${x}, ${y})`} filter="url(#emblem-shadow)">
                              <circle
                                cx={0}
                                cy={0}
                                r={5.4}
                                fill={meta.accentHex}
                                stroke="#ffffff"
                                strokeWidth="1.25"
                              />
                              <CompanyMapGlyph code={code} />
                              {count > 1 && (
                                <g transform="translate(4.1, -4.1)">
                                  <circle cx={0} cy={0} r={2.8} fill="#0f172a" stroke="#ffffff" strokeWidth="0.65" />
                                  <text
                                    x={0}
                                    y={0.95}
                                    textAnchor="middle"
                                    fontSize="3.8"
                                    fontWeight="800"
                                    fill="#ffffff"
                                  >
                                    {toPersianDigits(count)}
                                  </text>
                                </g>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}
                </g>

                {/* Neighboring Countries Badges */}
                {showTradeOverlay && (
                  <g>
                    {NEIGHBOR_COUNTRIES.map(neighbor => {
                      const isHovered = hoveredNeighbor?.id === neighbor.id;
                      const pillWidth = Math.max(48, neighbor.faName.length * 5.1 + 14);
                      return (
                        <g
                          key={neighbor.id}
                          transform={`translate(${neighbor.labelX}, ${neighbor.labelY}) scale(${emblemScale})`}
                          className="cursor-help"
                          onMouseEnter={() => {
                            setHoveredNeighbor(neighbor);
                            setHoveredCorridor(null);
                            setHoveredProvinceId(null);
                          }}
                          onMouseLeave={() => setHoveredNeighbor(null)}
                        >
                          <rect
                            x={-pillWidth / 2}
                            y={-9.5}
                            width={pillWidth}
                            height={17}
                            rx={4.5}
                            fill={isHovered ? '#fef3c7' : '#ffffff'}
                            fillOpacity={isHovered ? 1 : 0.9}
                            stroke={isHovered ? '#0f172a' : '#cbd5e1'}
                            strokeWidth={isHovered ? 1.2 : 0.85}
                          />
                          <text
                            x={0}
                            y={2.2}
                            textAnchor="middle"
                            fontSize="8.8"
                            fontWeight="800"
                            fill={isHovered ? '#0f172a' : '#475569'}
                          >
                            {neighbor.faName}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                )}

                {/* Energy Export / Import / Swap Corridors */}
                {showTradeOverlay && (
                  <g>
                    {visibleTradeCorridors.map(corridor => {
                      const meta = ENERGY_COMMODITY_META[corridor.commodity];
                      const isHovered = hoveredCorridor?.id === corridor.id;
                      const isDimmed = hoveredCorridor !== null && !isHovered;
                      const isImportOrSwap = corridor.direction !== 'export';
                      const directionSymbol = corridor.direction === 'export' ? '↗' : '↙';
                      const labelText = `${directionSymbol} ${corridor.shortLabel}`;
                      const pillWidth = Math.max(54, labelText.length * 4.4 + 14);

                      return (
                        <g
                          key={corridor.id}
                          style={{ opacity: isDimmed ? 0.3 : 1 }}
                          className="transition-opacity duration-150 cursor-pointer"
                          onMouseEnter={() => {
                            setHoveredCorridor(corridor);
                            setHoveredNeighbor(null);
                            setHoveredProvinceId(null);
                          }}
                          onMouseLeave={() => setHoveredCorridor(null)}
                        >
                          {/* Crisp white halo beneath line for readability */}
                          <path
                            d={corridor.pathD}
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth={isHovered ? 5.2 : 3.8}
                            strokeOpacity="0.88"
                            strokeLinecap="round"
                          />
                          {/* Directional route line */}
                          <path
                            d={corridor.pathD}
                            fill="none"
                            stroke={meta.colorHex}
                            strokeWidth={isHovered ? 3.2 : 2.15}
                            strokeDasharray={isImportOrSwap ? '5 3.5' : undefined}
                            strokeLinecap="round"
                            markerEnd={`url(#arrow-${corridor.commodity})`}
                          />
                          {/* Wider invisible hit-area along the route */}
                          <path
                            d={corridor.pathD}
                            fill="none"
                            stroke="transparent"
                            strokeWidth="14"
                          />
                          {/* Route badge pill */}
                          <g transform={`translate(${corridor.labelX}, ${corridor.labelY}) scale(${emblemScale})`}>
                            <rect
                              x={-pillWidth / 2}
                              y={-8}
                              width={pillWidth}
                              height={15}
                              rx={4}
                              fill={isImportOrSwap ? meta.softBgHex : '#ffffff'}
                              stroke={meta.colorHex}
                              strokeWidth={isHovered ? 1.5 : 1.05}
                              strokeDasharray={isImportOrSwap ? '2.5 1.5' : undefined}
                              filter="url(#emblem-shadow)"
                            />
                            <text
                              x={0}
                              y={2.1}
                              textAnchor="middle"
                              fontSize="7.3"
                              fontWeight="800"
                              fill={meta.colorHex}
                            >
                              {labelText}
                            </text>
                          </g>
                        </g>
                      );
                    })}
                  </g>
                )}
                  </>
                )}
              </svg>
            </div>

            {/* Hover Tooltip */}
            {drilledCountyDetails && hoveredSettlementObj && hoverPos && !isDragging ? (
              <div
                className="pointer-events-none absolute z-20 bg-slate-900/95 text-white rounded-lg px-3 py-2.5 shadow-xl border border-slate-700 text-xs max-w-[270px] space-y-1.5"
                style={{
                  left: Math.min(hoverPos.x + 14, (mapContainerRef.current?.clientWidth || 500) - 280),
                  top: Math.max(hoverPos.y - 12, 12)
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-300">
                    {hoveredSettlementObj.type === 'village' ? 'روستای' : 'شهر'}{' '}
                    {hoveredSettlementObj.name}
                  </span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      hoveredSettlementObj.type === 'village'
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/30'
                        : 'bg-sky-500/25 text-sky-300 border border-sky-400/30'
                    }`}
                  >
                    {hoveredSettlementObj.isCapital
                      ? 'مرکز شهرستان'
                      : hoveredSettlementObj.type === 'village'
                      ? 'روستا'
                      : 'شهر'}
                  </span>
                </div>
                {hoveredSettlementObj.ruralDistrict && (
                  <div className="text-[10.5px] text-slate-300">
                    {hoveredSettlementObj.ruralDistrict}
                  </div>
                )}
                {hoveredSettlementObj.facilities.length > 0 ? (
                  <div className="pt-1 border-t border-slate-700/80 space-y-1">
                    {hoveredSettlementObj.facilities.map((item, idx) => {
                      const meta = MAP_COMPANIES[item.companyCode];
                      return (
                        <div key={idx} className="flex items-start gap-1.5 text-[10.5px]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0 mt-1"
                            style={{ backgroundColor: meta.accentHex }}
                          />
                          <span className="text-slate-100 leading-snug">{item.facility.name}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[10.5px] text-slate-400">
                    فاقد تاسیسات شاخص ثبت‌شده در این برش
                  </div>
                )}
              </div>
            ) : drilledProvinceData && hoveredCountyObj && hoverPos && !isDragging && !drilledCountyDetails ? (
              (() => {
                const cStats = countyFacilityIndex.get(hoveredCountyObj.id);
                return (
                  <div
                    className="pointer-events-none absolute z-20 bg-slate-900/95 text-white rounded-lg px-3 py-2 shadow-xl border border-slate-700 text-xs max-w-[250px]"
                    style={{
                      left: Math.min(hoverPos.x + 14, (mapContainerRef.current?.clientWidth || 500) - 260),
                      top: Math.max(hoverPos.y - 12, 12)
                    }}
                  >
                    <div className="font-bold text-amber-300 flex items-center justify-between gap-2">
                      <span>شهرستان {hoveredCountyObj.faName}</span>
                      <span className="text-[10px] text-slate-300 font-normal">دوبار کلیک: شهرها و روستاها</span>
                    </div>
                    {cStats && cStats.totalCount > 0 ? (
                      <div className="mt-1.5 space-y-1">
                        {MAP_COMPANY_ORDER.map(code => {
                          const count = cStats.byCompany[code]?.length || 0;
                          if (count === 0) return null;
                          const meta = MAP_COMPANIES[code];
                          return (
                            <div key={code} className="flex items-center justify-between gap-3 text-[11px]">
                              <span className="flex items-center gap-1.5 text-slate-200">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: meta.accentHex }}
                                />
                                <span>{meta.shortTitle}</span>
                              </span>
                              <span className="font-bold tabular-nums text-white">
                                {toPersianDigits(count)} تاسیسات
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="mt-1 text-[10.5px] text-slate-300">
                        فاقد تاسیسات شاخص ثبت‌شده در این برش
                      </div>
                    )}
                  </div>
                );
              })()
            ) : hoveredCorridor && hoverPos && !isDragging && !drilledProvinceData ? (
              <div
                className="pointer-events-none absolute z-20 bg-slate-900/95 text-white rounded-lg px-3.5 py-2.5 shadow-xl border border-slate-700 text-xs max-w-[280px] space-y-1.5"
                style={{
                  left: Math.min(hoverPos.x + 14, (mapContainerRef.current?.clientWidth || 500) - 290),
                  top: Math.max(hoverPos.y - 12, 12)
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      hoveredCorridor.direction === 'export'
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/30'
                        : 'bg-sky-500/25 text-sky-300 border border-sky-400/30'
                    }`}
                  >
                    {hoveredCorridor.directionFa}
                  </span>
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800"
                    style={{ color: ENERGY_COMMODITY_META[hoveredCorridor.commodity].softBgHex }}
                  >
                    {ENERGY_COMMODITY_META[hoveredCorridor.commodity].faName}
                  </span>
                </div>
                <div className="font-bold text-amber-300 leading-snug">
                  {hoveredCorridor.title}
                </div>
                <div className="text-[11px] text-slate-300 space-y-0.5">
                  <div>
                    <span className="text-slate-400">مبدا: </span>
                    <span className="text-white">{hoveredCorridor.originFa}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">مقصد: </span>
                    <span className="text-white">{hoveredCorridor.destinationFa}</span>
                  </div>
                </div>
                <div className="text-[10.5px] text-slate-300 pt-1 border-t border-slate-700/80 leading-relaxed">
                  {hoveredCorridor.details}
                </div>
              </div>
            ) : hoveredNeighbor && hoverPos && !isDragging && !drilledProvinceData ? (
              <div
                className="pointer-events-none absolute z-20 bg-slate-900/95 text-white rounded-lg px-3.5 py-2.5 shadow-xl border border-slate-700 text-xs max-w-[260px] space-y-1"
                style={{
                  left: Math.min(hoverPos.x + 14, (mapContainerRef.current?.clientWidth || 500) - 270),
                  top: Math.max(hoverPos.y - 12, 12)
                }}
              >
                <div className="font-bold text-amber-300">
                  کشور همسایه: {hoveredNeighbor.faName}
                </div>
                <div className="text-[11px] text-slate-200 leading-relaxed">
                  {hoveredNeighbor.energyRelation}
                </div>
              </div>
            ) : hoveredProvinceData && hoverPos && !isDragging && !drilledProvinceData ? (
              <div
                className="pointer-events-none absolute z-20 bg-slate-900/95 text-white rounded-lg px-3 py-2 shadow-xl border border-slate-700 text-xs max-w-[240px]"
                style={{
                  left: Math.min(hoverPos.x + 14, (mapContainerRef.current?.clientWidth || 500) - 250),
                  top: Math.max(hoverPos.y - 12, 12)
                }}
              >
                <div className="font-bold text-amber-300 flex items-center justify-between gap-2">
                  <span>استان {hoveredProvinceData.faName}</span>
                  <span className="text-[10px] text-slate-300 font-normal">دوبار کلیک: شهرستان‌ها</span>
                </div>
                <div className="mt-1.5 space-y-1">
                  {MAP_COMPANY_ORDER.map(code => {
                    const count = hoveredProvinceData.facilities[code]?.length || 0;
                    if (count === 0) return null;
                    if (effectiveCompanyFilter !== 'ALL' && effectiveCompanyFilter !== code) return null;
                    const meta = MAP_COMPANIES[code];
                    return (
                      <div key={code} className="flex items-center justify-between gap-3 text-[11px]">
                        <span className="flex items-center gap-1.5 text-slate-200">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: meta.accentHex }}
                          />
                          <span>{meta.shortTitle}</span>
                        </span>
                        <span className="font-bold tabular-nums text-white">
                          {toPersianDigits(count)} تاسیسات
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Embedded 4-Company Emblem & Energy Trade Legend Bar at Bottom of Map */}
            <div className="px-3 py-2.5 bg-white/95 backdrop-blur-xs border-t border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-700">راهنمای نشان‌های روی نقشه:</span>
                  {MAP_COMPANY_ORDER.filter(
                    code => !lockedMapCompany || lockedMapCompany === code
                  ).map(code => {
                    const meta = MAP_COMPANIES[code];
                    const isActive = effectiveCompanyFilter === 'ALL' || effectiveCompanyFilter === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        disabled={Boolean(lockedMapCompany)}
                        onClick={() => {
                          if (!lockedMapCompany) {
                            setSelectedCompanyFilter(prev => (prev === code ? 'ALL' : code));
                          }
                        }}
                        className={`inline-flex items-center gap-2 text-xs transition-opacity ${
                          lockedMapCompany ? 'cursor-default' : 'cursor-pointer'
                        } ${
                          isActive ? 'opacity-100' : 'opacity-40 hover:opacity-75'
                        }`}
                      >
                        <svg width="18" height="18" viewBox="-7 -7 14 14" className="shrink-0">
                          <circle cx="0" cy="0" r="6" fill={meta.accentHex} stroke="#ffffff" strokeWidth="1.2" />
                          <CompanyMapGlyph code={code} />
                        </svg>
                        <span className="font-semibold text-slate-800">{meta.fullTitle}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  اعداد کنار هر نشان بیانگر تعداد مجموعه‌های شاخص در استان است
                </div>
              </div>

              {showTradeOverlay && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px]">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-bold text-slate-700">راهنمای مسیرهای صادرات و واردات:</span>
                    <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                      <span className="inline-block w-5 border-t-2 border-slate-700" />
                      <span>↗ خط ممتد: صادرات</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                      <span className="inline-block w-5 border-t-2 border-dashed border-slate-700" />
                      <span>↙ خط نقطه‌چین: واردات / سوآپ</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    {ENERGY_COMMODITY_ORDER.map(code => {
                      const meta = ENERGY_COMMODITY_META[code];
                      return (
                        <span key={code} className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: meta.colorHex }}
                          />
                          <span>{meta.faName}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Side Panel: Province Facilities Detail OR National Overview */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden">
          {selectedProvinceData ? (
            <>
              {/* Selected Province Header */}
              <div className="p-4 border-b border-slate-200 bg-slate-50/80">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <span>اطلاعات استانی</span>
                      <span aria-hidden="true">·</span>
                      <span>مرکز: {selectedProvinceData.capital}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                      استان {selectedProvinceData.faName}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {drilledCountyObj ? (
                      <button
                        type="button"
                        onClick={exitCountyDrilldown}
                        className="px-2.5 py-1 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg cursor-pointer"
                      >
                        بازگشت به شهرستان‌ها
                      </button>
                    ) : drilledProvinceId !== selectedProvinceData.mapId ? (
                      <button
                        type="button"
                        onClick={() => enterProvinceDrilldown(selectedProvinceData.mapId)}
                        className="px-2.5 py-1 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg cursor-pointer"
                      >
                        نقشه شهرستان‌ها
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={exitProvinceDrilldown}
                        className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                      >
                        نقشه استان‌ها
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProvinceId(null);
                        setDrilledProvinceId(null);
                        setSelectedCountyId(null);
                        setDrilledCountyId(null);
                        setSelectedSettlementName(null);
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
                    >
                      نمای کشوری
                    </button>
                  </div>
                </div>

                {/* Live HR System Positions Summary for this Province */}
                {(() => {
                  const sysStats = provinceSystemCounts.get(normalizeProvinceName(selectedProvinceData.appProvinceName));
                  return (
                    <div className="mt-3 pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                      <div className="text-slate-600 tabular-nums">
                        سمت‌های ثبت‌شده در سامانه:{' '}
                        <span className="font-bold text-slate-900">
                          {toPersianDigits(sysStats?.total || 0)}
                        </span>
                        {sysStats && sysStats.vacant > 0 && (
                          <span className="text-amber-700 mr-1.5">
                            ({toPersianDigits(sysStats.vacant)} بلاتصدی)
                          </span>
                        )}
                      </div>
                      {sysStats && sysStats.total > 0 && (
                        <button
                          type="button"
                          onClick={() => handleViewProvincePositions(selectedProvinceData)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
                        >
                          <span>مشاهده سمت‌ها</span>
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Side Panel Body: Level-3 County Cities/Villages OR Level-2 Province Divisions */}
              <div className="p-4 space-y-4 overflow-y-auto max-h-[600px] flex-1">
                {drilledCountyDetails && drilledCountyObj ? (
                  <>
                    {/* Level 3 Box: Cities & Villages inside the Drilled County */}
                    <div className="rounded-xl border border-amber-200/90 bg-amber-50/40 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>
                            شهرها و روستاهای شهرستان {drilledCountyObj.faName}
                          </span>
                        </div>
                        {selectedSettlementName && (
                          <button
                            type="button"
                            onClick={() => setSelectedSettlementName(null)}
                            className="text-[11px] font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
                          >
                            نمایش همه نقاط
                          </button>
                        )}
                      </div>

                      {/* Filter Tabs: All / Cities / Villages */}
                      <div className="inline-flex p-0.5 rounded-lg bg-white border border-slate-200 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setSettlementTypeFilter('all')}
                          className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            settlementTypeFilter === 'all'
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          همه ({toPersianDigits(drilledCountyDetails.placedSettlements.length)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettlementTypeFilter('city')}
                          className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            settlementTypeFilter === 'city'
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          شهرها ({toPersianDigits(drilledCountyDetails.citiesCount)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettlementTypeFilter('village')}
                          className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            settlementTypeFilter === 'village'
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          روستاها ({toPersianDigits(drilledCountyDetails.villagesCount)})
                        </button>
                      </div>

                      {/* Clickable Settlements List */}
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pl-1">
                        {drilledCountyDetails.placedSettlements
                          .filter(
                            s =>
                              settlementTypeFilter === 'all' || s.type === settlementTypeFilter
                          )
                          .map(s => {
                            const isSelected = selectedSettlementName === s.name;
                            const facCount = s.facilities.length;
                            return (
                              <button
                                key={`${s.type}-${s.name}`}
                                type="button"
                                onClick={() =>
                                  setSelectedSettlementName(prev =>
                                    prev === s.name ? null : s.name
                                  )
                                }
                                onMouseEnter={() => setHoveredSettlementName(s.name)}
                                onMouseLeave={() => setHoveredSettlementName(null)}
                                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-slate-900 text-white border-slate-900 font-bold'
                                    : facCount > 0
                                    ? 'bg-white text-slate-900 border-amber-300 hover:border-slate-900 font-semibold'
                                    : 'bg-white/80 text-slate-700 border-slate-200 hover:bg-white'
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 shrink-0 ${
                                    s.type === 'village'
                                      ? 'rotate-45 rounded-[1px] bg-emerald-500'
                                      : 'rounded-full bg-blue-600'
                                  }`}
                                />
                                <span>{s.name}</span>
                                <span
                                  className={`text-[9.5px] px-1 rounded ${
                                    isSelected
                                      ? 'bg-white/20 text-slate-100'
                                      : s.type === 'village'
                                      ? 'bg-emerald-50 text-emerald-800'
                                      : 'bg-sky-50 text-sky-800'
                                  }`}
                                >
                                  {s.isCapital ? 'مرکز' : s.type === 'village' ? 'روستا' : 'شهر'}
                                </span>
                                {facCount > 0 && (
                                  <span
                                    className={`text-[10px] font-vazir-fd tabular-nums px-1 rounded ${
                                      isSelected
                                        ? 'bg-amber-400 text-slate-950 font-bold'
                                        : 'bg-amber-100 text-amber-900 font-bold'
                                    }`}
                                  >
                                    {toPersianDigits(facCount)}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                      </div>
                    </div>

                    {/* Level 3 Facilities Stationed in Cities & Villages */}
                    <div className="text-xs font-bold text-slate-800">
                      {selectedSettlementObj
                        ? `تاسیسات مستقر در ${
                            selectedSettlementObj.type === 'village' ? 'روستای' : 'شهر'
                          } ${selectedSettlementObj.name}`
                        : `تاسیسات مستقر در شهرها و روستاهای شهرستان ${drilledCountyObj.faName}`}
                    </div>

                    {(() => {
                      const targetSettlements = drilledCountyDetails.placedSettlements.filter(s => {
                        if (selectedSettlementName) return s.name === selectedSettlementName;
                        if (
                          settlementTypeFilter !== 'all' &&
                          s.type !== settlementTypeFilter
                        ) {
                          return false;
                        }
                        return s.facilities.length > 0;
                      });

                      const settlementsWithFacs = targetSettlements.filter(
                        s => s.facilities.length > 0
                      );

                      if (settlementsWithFacs.length === 0) {
                        return (
                          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center space-y-2">
                            <Building2 className="w-6 h-6 text-slate-400 mx-auto" />
                            <div className="text-xs font-bold text-slate-700">
                              {selectedSettlementObj
                                ? `در ${
                                    selectedSettlementObj.type === 'village' ? 'روستای' : 'شهر'
                                  } ${selectedSettlementObj.name} تاسیسات شاخصی از شرکت‌های منتخب ثبت نشده است.`
                                : `در شهرها و روستاهای فیلترشده شهرستان ${drilledCountyObj.faName} تاسیسات شاخصی ثبت نشده است.`}
                            </div>
                            {selectedSettlementObj && (
                              <button
                                type="button"
                                onClick={() => setSelectedSettlementName(null)}
                                className="text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
                              >
                                نمایش همه تاسیسات شهرستان {drilledCountyObj.faName}
                              </button>
                            )}
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-3">
                          {settlementsWithFacs.map(settlement => (
                            <div
                              key={`fac-${settlement.type}-${settlement.name}`}
                              className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className={`w-2.5 h-2.5 shrink-0 ${
                                        settlement.type === 'village'
                                          ? 'rotate-45 rounded-[1px] bg-emerald-600'
                                          : 'rounded-full bg-blue-600'
                                      }`}
                                    />
                                    <span className="text-xs font-bold text-slate-900">
                                      {settlement.type === 'village' ? 'روستای' : 'شهر'}{' '}
                                      {settlement.name}
                                    </span>
                                    <span
                                      className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                        settlement.type === 'village'
                                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                          : 'bg-sky-50 text-sky-800 border border-sky-200'
                                      }`}
                                    >
                                      {settlement.isCapital
                                        ? 'شهر مرکز شهرستان'
                                        : settlement.type === 'village'
                                        ? 'روستا'
                                        : 'شهر'}
                                    </span>
                                  </div>
                                  {settlement.ruralDistrict && (
                                    <div className="text-[10.5px] text-slate-500 mt-0.5">
                                      {settlement.ruralDistrict}
                                    </div>
                                  )}
                                </div>
                                <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded tabular-nums shrink-0">
                                  {toPersianDigits(settlement.facilities.length)} تاسیسات
                                </span>
                              </div>

                              <ul className="space-y-3">
                                {settlement.facilities.map(({ companyCode, facility }, idx) => {
                                  const meta = MAP_COMPANIES[companyCode];
                                  const logo = COMPANY_LOGOS[companyCode];
                                  const wf = resolveFacilityStats(
                                    facility,
                                    companyCode,
                                    selectedProvinceData
                                  );
                                  return (
                                    <li
                                      key={`${companyCode}-${idx}`}
                                      className="text-xs leading-relaxed border-b border-slate-100 last:border-b-0 pb-3 last:pb-0"
                                    >
                                      <div className="flex items-center justify-between gap-2 mb-1">
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                                          <span className="w-5 h-5 rounded bg-white border border-slate-200 p-0.5 flex items-center justify-center shrink-0">
                                            <img
                                              src={logo.src}
                                              alt={logo.alt}
                                              referrerPolicy="no-referrer"
                                              className="w-full h-full object-contain"
                                            />
                                          </span>
                                          <span className={meta.textClass}>{meta.fullTitle}</span>
                                        </span>
                                        <span
                                          className={`text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap ${
                                            wf ? 'text-slate-700' : 'text-slate-400 font-medium'
                                          }`}
                                        >
                                          مصوب:{' '}
                                          {wf
                                            ? toPersianDigits(wf.approvedPositions)
                                            : MISSING_DATA_LABEL}
                                        </span>
                                      </div>

                                      <div className="font-semibold text-slate-800">
                                        {facility.name}
                                      </div>
                                      <div className="text-[11px] text-slate-500 mt-0.5">
                                        {facility.facilityType}
                                      </div>

                                      <div className="mt-2 pt-2 border-t border-slate-100/90 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px] tabular-nums bg-slate-50/70 rounded-lg px-2.5 py-2">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-slate-600">سمت‌های مصوب سازمانی:</span>
                                          <span
                                            className={
                                              wf ? 'font-bold text-slate-900' : 'text-slate-400 font-medium'
                                            }
                                          >
                                            {wf ? toPersianDigits(wf.approvedPositions) : MISSING_DATA_LABEL}
                                          </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-slate-600">سمت‌های بلاتصدی:</span>
                                          <span
                                            className={
                                              wf ? 'font-bold text-amber-700' : 'text-slate-400 font-medium'
                                            }
                                          >
                                            {wf ? toPersianDigits(wf.vacantPositions) : MISSING_DATA_LABEL}
                                          </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-slate-600">سمت‌های دارای شاغل:</span>
                                          <span
                                            className={
                                              wf ? 'font-bold text-emerald-700' : 'text-slate-400 font-medium'
                                            }
                                          >
                                            {wf ? toPersianDigits(wf.occupiedPositions) : MISSING_DATA_LABEL}
                                          </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-slate-600">شاغلین رسمی و پیمانی:</span>
                                          <span
                                            className={
                                              wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'
                                            }
                                          >
                                            {wf
                                              ? toPersianDigits(wf.officialAndPeymani)
                                              : MISSING_DATA_LABEL}
                                          </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-slate-600">شاغلین کارگری (رسمی):</span>
                                          <span
                                            className={
                                              wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'
                                            }
                                          >
                                            {wf ? toPersianDigits(wf.officialWorker) : MISSING_DATA_LABEL}
                                          </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-slate-600">قرارداد مدت معین:</span>
                                          <span
                                            className={
                                              wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'
                                            }
                                          >
                                            {wf ? toPersianDigits(wf.fixedTerm) : MISSING_DATA_LABEL}
                                          </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-slate-600">قرارداد مدت موقت:</span>
                                          <span
                                            className={
                                              wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'
                                            }
                                          >
                                            {wf ? toPersianDigits(wf.tempTerm) : MISSING_DATA_LABEL}
                                          </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-slate-600">نیروهای پیمانکاری:</span>
                                          <span
                                            className={
                                              wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'
                                            }
                                          >
                                            {wf ? toPersianDigits(wf.contractor) : MISSING_DATA_LABEL}
                                          </span>
                                        </div>
                                      </div>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <>
                {/* 1. Administrative Divisions Box: Counties & Official Cities of the Province */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>
                        تقسیمات کشوری ({toPersianDigits(activeProvinceCounties.length)} شهرستان · {toPersianDigits(activeProvinceOfficialCities.length)} شهر)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedCountyObj && (
                        <button
                          type="button"
                          onClick={() => enterCountyDrilldown(selectedCountyObj.id)}
                          className="text-[11px] font-bold text-amber-800 hover:text-amber-950 cursor-pointer"
                        >
                          شهرها و روستاهای {selectedCountyObj.faName}
                        </button>
                      )}
                      {selectedCountyId && (
                        <button
                          type="button"
                          onClick={() => setSelectedCountyId(null)}
                          className="text-[11px] font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
                        >
                          همه شهرستان‌ها
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Clickable Counties Selector (Click: filter, Double-Click: drill into cities & villages) */}
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pl-1">
                    {activeProvinceCounties.map(county => {
                      const cStats = countyFacilityIndex.get(county.id);
                      const facCount = cStats?.totalCount || 0;
                      const isCountySelected = selectedCountyId === county.id;

                      return (
                        <button
                          key={county.id}
                          type="button"
                          title="کلیک: انتخاب شهرستان · دوبار کلیک: شهرها، روستاها و تاسیسات شهرستان"
                          onClick={() => {
                            if (drilledProvinceId !== selectedProvinceData.mapId) {
                              setDrilledProvinceId(selectedProvinceData.mapId);
                              setZoom(1);
                              setPan({ x: 0, y: 0 });
                            }
                            setSelectedCountyId(prev => (prev === county.id ? null : county.id));
                          }}
                          onDoubleClick={() => enterCountyDrilldown(county.id)}
                          className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] transition-colors cursor-pointer ${
                            isCountySelected
                              ? 'bg-slate-900 text-white border-slate-900 font-bold'
                              : facCount > 0
                              ? 'bg-white text-slate-900 border-amber-300 hover:border-slate-900 font-semibold'
                              : 'bg-white/70 text-slate-600 border-slate-200 hover:bg-white'
                          }`}
                        >
                          <span>{county.faName}</span>
                          {facCount > 0 && (
                            <span
                              className={`text-[10px] font-vazir-fd tabular-nums px-1 rounded ${
                                isCountySelected
                                  ? 'bg-amber-400 text-slate-950 font-bold'
                                  : 'bg-amber-100 text-amber-900 font-bold'
                              }`}
                            >
                              {toPersianDigits(facCount)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Expandable List of All Official Cities in the Province */}
                  {activeProvinceOfficialCities.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => setShowAllProvinceCities(v => !v)}
                        className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                      >
                        <span>
                          فهرست شهرهای رسمی استان ({toPersianDigits(activeProvinceOfficialCities.length)} شهر)
                        </span>
                        {showAllProvinceCities ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {showAllProvinceCities && (
                        <div className="mt-2 max-h-36 overflow-y-auto flex flex-wrap gap-1 pt-1">
                          {activeProvinceOfficialCities.map(cityName => {
                            const normCity = normalizeGeoTitle(cityName);
                            const matchedCountyIds = matchFacilityCitiesToCounties(
                              cityName,
                              activeProvinceCounties
                            );
                            const hasFac = matchedCountyIds.some(
                              id => (countyFacilityIndex.get(id)?.totalCount || 0) > 0
                            );
                            return (
                              <span
                                key={normCity}
                                className={`px-1.5 py-0.5 rounded text-[10.5px] border ${
                                  hasFac
                                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200 font-semibold'
                                    : 'bg-white text-slate-600 border-slate-200'
                                }`}
                              >
                                {cityName}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. View Mode Toggle: By City/County vs By Company */}
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-800">
                    {selectedCountyObj
                      ? `تاسیسات شهرستان ${selectedCountyObj.faName}`
                      : 'تاسیسات شرکت‌ها به تفکیک شهر'}
                  </div>
                  <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPanelGroupingMode('city')}
                      className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                        panelGroupingMode === 'city'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      بر اساس شهر
                    </button>
                    <button
                      type="button"
                      onClick={() => setPanelGroupingMode('company')}
                      className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                        panelGroupingMode === 'company'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      بر اساس شرکت
                    </button>
                  </div>
                </div>

                {panelGroupingMode === 'city' ? (
                  cityFacilitiesGroups.length > 0 ? (
                    <div className="space-y-3">
                      {cityFacilitiesGroups.map(group => (
                        <div
                          key={group.cityLabel}
                          className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span className="text-xs font-bold text-slate-900 truncate">
                                شهر / منطقه: {group.cityLabel}
                              </span>
                            </div>
                            <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded tabular-nums shrink-0">
                              {toPersianDigits(group.items.length)} تاسیسات
                            </span>
                          </div>

                          <ul className="space-y-3">
                            {group.items.map(({ companyCode, facility }, idx) => {
                              const meta = MAP_COMPANIES[companyCode];
                              const logo = COMPANY_LOGOS[companyCode];
                              const wf = resolveFacilityStats(
                                facility,
                                companyCode,
                                selectedProvinceData
                              );
                              return (
                                <li
                                  key={`${companyCode}-${idx}`}
                                  className="text-xs leading-relaxed border-b border-slate-100 last:border-b-0 pb-3 last:pb-0"
                                >
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                                      <span className="w-5 h-5 rounded bg-white border border-slate-200 p-0.5 flex items-center justify-center shrink-0">
                                        <img
                                          src={logo.src}
                                          alt={logo.alt}
                                          referrerPolicy="no-referrer"
                                          className="w-full h-full object-contain"
                                        />
                                      </span>
                                      <span className={meta.textClass}>{meta.fullTitle}</span>
                                    </span>
                                    <span
                                      className={`text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap ${
                                        wf ? 'text-slate-700' : 'text-slate-400 font-medium'
                                      }`}
                                    >
                                      مصوب: {wf ? toPersianDigits(wf.approvedPositions) : MISSING_DATA_LABEL}
                                    </span>
                                  </div>

                                  <div className="font-semibold text-slate-800">{facility.name}</div>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {facility.facilityType}
                                  </div>

                                  <div className="mt-2 pt-2 border-t border-slate-100/90 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px] tabular-nums bg-slate-50/70 rounded-lg px-2.5 py-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">سمت‌های مصوب سازمانی:</span>
                                      <span className={wf ? 'font-bold text-slate-900' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.approvedPositions) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">سمت‌های بلاتصدی:</span>
                                      <span className={wf ? 'font-bold text-amber-700' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.vacantPositions) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">سمت‌های دارای شاغل:</span>
                                      <span className={wf ? 'font-bold text-emerald-700' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.occupiedPositions) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">شاغلین رسمی و پیمانی:</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.officialAndPeymani) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">شاغلین کارگری (رسمی):</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.officialWorker) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">قرارداد مدت معین:</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.fixedTerm) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">قرارداد مدت موقت:</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.tempTerm) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">نیروهای پیمانکاری:</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.contractor) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center space-y-2">
                      <Building2 className="w-6 h-6 text-slate-400 mx-auto" />
                      <div className="text-xs font-bold text-slate-700">
                        {selectedCountyObj
                          ? `در شهرستان ${selectedCountyObj.faName} تاسیسات شاخصی از شرکت‌های منتخب ثبت نشده است.`
                          : 'تاسیسات شاخصی برای فیلتر انتخاب‌شده یافت نشد.'}
                      </div>
                      {selectedCountyObj && (
                        <button
                          type="button"
                          onClick={() => setSelectedCountyId(null)}
                          className="text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
                        >
                          نمایش همه شهرهای استان {selectedProvinceData.faName}
                        </button>
                      )}
                    </div>
                  )
                ) : (
                  MAP_COMPANY_ORDER.filter(code => effectiveCompanyFilter === 'ALL' || effectiveCompanyFilter === code).map(code => {
                    const meta = MAP_COMPANIES[code];
                    const logo = COMPANY_LOGOS[code];
                    const rawList = selectedProvinceData.facilities[code] || [];
                    const list = selectedCountyId
                      ? rawList.filter(fac =>
                          matchFacilityCitiesToCounties(fac.city, activeProvinceCounties).includes(
                            selectedCountyId
                          )
                        )
                      : rawList;

                    return (
                      <div
                        key={code}
                        className={`rounded-xl border p-3 ${
                          list.length > 0 ? 'border-slate-200 bg-white' : 'border-slate-100 bg-slate-50/60 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 h-7 rounded-md bg-white border border-slate-200 p-0.5 flex items-center justify-center shrink-0">
                              <img
                                src={logo.src}
                                alt={logo.alt}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            </span>
                            <svg width="16" height="16" viewBox="-7 -7 14 14" className="shrink-0">
                              <circle cx="0" cy="0" r="6" fill={meta.accentHex} />
                              <CompanyMapGlyph code={code} />
                            </svg>
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {meta.fullTitle}
                            </span>
                          </div>
                          <span className={`text-xs font-bold tabular-nums shrink-0 ${meta.textClass}`}>
                            {toPersianDigits(list.length)} مورد
                          </span>
                        </div>

                        {list.length > 0 ? (
                          <ul className="mt-2.5 space-y-3">
                            {list.map((fac, idx) => {
                              const wf = resolveFacilityStats(fac, code, selectedProvinceData);
                              return (
                                <li
                                  key={idx}
                                  className="text-xs leading-relaxed border-b border-slate-100 last:border-b-0 pb-3 last:pb-0"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="font-semibold text-slate-800">{fac.name}</div>
                                    <span
                                      className={`text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap ${
                                        wf ? 'text-slate-700' : 'text-slate-400 font-medium'
                                      }`}
                                    >
                                      مصوب: {wf ? toPersianDigits(wf.approvedPositions) : MISSING_DATA_LABEL}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                                    <span>{fac.city}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{fac.facilityType}</span>
                                  </div>

                                  <div className="mt-2 pt-2 border-t border-slate-100/90 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px] tabular-nums bg-slate-50/70 rounded-lg px-2.5 py-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">سمت‌های مصوب سازمانی:</span>
                                      <span className={wf ? 'font-bold text-slate-900' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.approvedPositions) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">سمت‌های بلاتصدی:</span>
                                      <span className={wf ? 'font-bold text-amber-700' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.vacantPositions) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">سمت‌های دارای شاغل:</span>
                                      <span className={wf ? 'font-bold text-emerald-700' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.occupiedPositions) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">شاغلین رسمی و پیمانی:</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.officialAndPeymani) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">شاغلین کارگری (رسمی):</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.officialWorker) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">قرارداد مدت معین:</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.fixedTerm) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">قرارداد مدت موقت:</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.tempTerm) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-600">نیروهای پیمانکاری:</span>
                                      <span className={wf ? 'font-semibold text-slate-800' : 'text-slate-400 font-medium'}>
                                        {wf ? toPersianDigits(wf.contractor) : MISSING_DATA_LABEL}
                                      </span>
                                    </div>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <p className="text-[11px] text-slate-400 mt-2">
                            تاسیسات شاخصی از این شرکت در این {selectedCountyObj ? 'شهرستان' : 'استان'} ثبت نشده است.
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
                  </>
                )}
              </div>
            </>
          ) : (
            /* National Summary View (Default before selecting a province) */
            <>
              <div className="p-4 border-b border-slate-200 bg-slate-50/80">
                <h3 className="text-sm font-bold text-slate-900">
                  پوشش استانی شرکت‌های اصلی صنعت نفت
                </h3>
              </div>

              <div className="p-4 space-y-3 overflow-y-auto max-h-[620px] flex-1">
                {MAP_COMPANY_ORDER.filter(
                  code => !lockedMapCompany || lockedMapCompany === code
                ).map(code => {
                  const meta = MAP_COMPANIES[code];
                  const logo = COMPANY_LOGOS[code];
                  const st = nationalStats[code];
                  const isActive = effectiveCompanyFilter === code;

                  return (
                    <div
                      key={code}
                      className={`w-full text-right p-3.5 rounded-xl border transition-all ${
                        isActive
                          ? 'border-slate-900 bg-slate-50/90 ring-1 ring-slate-900/15'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={Boolean(lockedMapCompany)}
                        onClick={() => {
                          if (!lockedMapCompany) {
                            setSelectedCompanyFilter(prev => (prev === code ? 'ALL' : code));
                          }
                        }}
                        className={`w-full text-right flex items-center justify-between gap-2 group ${
                          lockedMapCompany ? 'cursor-default' : 'cursor-pointer'
                        }`}
                        title={
                          lockedMapCompany
                            ? 'نمایش تاسیسات شرکت محل خدمت شما'
                            : 'کلیک برای فیلتر تاسیسات این شرکت روی نقشه'
                        }
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-white border border-slate-200 p-0.5 flex items-center justify-center shrink-0">
                            <img
                              src={logo.src}
                              alt={logo.alt}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5 group-hover:text-slate-700">
                              <svg width="14" height="14" viewBox="-7 -7 14 14" className="shrink-0">
                                <circle cx="0" cy="0" r="6" fill={meta.accentHex} />
                                <CompanyMapGlyph code={code} />
                              </svg>
                              <span className="truncate">{meta.fullTitle}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 tabular-nums">
                              <span>حضور در <strong className="text-slate-800">{toPersianDigits(st.provincesCount)}</strong> استان</span>
                              <span aria-hidden="true">·</span>
                              <span className={`font-bold ${meta.textClass}`}>
                                {toPersianDigits(st.facilitiesCount)} مجموعه شاخص
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className={`text-[11px] font-semibold shrink-0 px-2 py-1 rounded-md border transition-colors ${
                          isActive
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-600 border-slate-200 group-hover:bg-slate-100'
                        }`}>
                          {lockedMapCompany ? 'شرکت محل خدمت' : isActive ? 'فیلتر فعال' : 'نمایش روی نقشه'}
                        </span>
                      </button>

                      {/* Philosophy, Core Responsibilities, and Capacity/Service Scope */}
                      <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2 text-[11.5px] leading-relaxed text-slate-600">
                        <div>
                          <span className="font-bold text-slate-800">فلسفه وجودی: </span>
                          <span>{meta.philosophy}</span>
                        </div>
                        <div>
                          <span className="font-bold text-slate-800">وظایف و مسئولیت‌ها: </span>
                          <span>{meta.responsibilities}</span>
                        </div>
                        <div>
                          <span className="font-bold text-slate-800">تولید و محدوده خدمت‌رسانی: </span>
                          <span className="tabular-nums">{meta.capacityAndScope}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Quick Access to Major Energy Hub Provinces */}
                <div className="pt-3 border-t border-slate-200">
                  <div className="text-xs font-bold text-slate-700 mb-2">
                    قطب‌های اصلی انرژی و صنعت نفت:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {quickHubProvinces.map(mapId => {
                      const prov = FACILITIES_BY_MAP_ID.get(mapId);
                      if (!prov) return null;
                      return (
                        <button
                          key={mapId}
                          type="button"
                          onClick={() => selectProvince(mapId)}
                          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-900 hover:text-white hover:border-slate-900 text-slate-700 transition-colors cursor-pointer"
                        >
                          {prov.faName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
