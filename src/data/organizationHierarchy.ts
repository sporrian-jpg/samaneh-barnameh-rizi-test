import hierarchyDataRaw from './organizationHierarchy.json';
import { CompanyCode, COMPANIES } from '../types';

export interface SubOrganizationNode {
  name: string;
  layer5: string[];
}

export interface OrganizationNode {
  name: string;
  subOrganizations: SubOrganizationNode[];
}

export interface ManagementNode {
  name: string;
  organizations: OrganizationNode[];
}

export type OrganizationHierarchyTree = Record<CompanyCode, ManagementNode[]>;

export const ORGANIZATION_HIERARCHY: OrganizationHierarchyTree = hierarchyDataRaw as unknown as OrganizationHierarchyTree;

/**
 * Returns list of management / subsidiary names for a given company code
 */
export function getManagementsForCompany(companyCode: CompanyCode): string[] {
  const list = ORGANIZATION_HIERARCHY[companyCode] || [];
  return list.map(m => m.name);
}

/**
 * Returns list of organizations for a given company and management
 */
export function getOrganizationsForManagement(companyCode: CompanyCode, managementName: string): string[] {
  const companyManagements = ORGANIZATION_HIERARCHY[companyCode] || [];
  const foundMgt = companyManagements.find(m => m.name === managementName);
  if (!foundMgt) return [];
  return foundMgt.organizations.map(o => o.name);
}

/**
 * Returns list of sub-organizations for a given company, management and organization
 */
export function getSubOrganizationsForOrg(
  companyCode: CompanyCode, 
  managementName: string, 
  orgName: string
): string[] {
  const companyManagements = ORGANIZATION_HIERARCHY[companyCode] || [];
  const foundMgt = companyManagements.find(m => m.name === managementName);
  if (!foundMgt) return [];
  const foundOrg = foundMgt.organizations.find(o => o.name === orgName);
  if (!foundOrg) return [];
  return foundOrg.subOrganizations.map(so => so.name);
}

/**
 * Returns list of 5th layer items for a given sub-organization
 */
export function getLayer5ForSubOrg(
  companyCode: CompanyCode,
  managementName: string,
  orgName: string,
  subOrgName: string
): string[] {
  const companyManagements = ORGANIZATION_HIERARCHY[companyCode] || [];
  const foundMgt = companyManagements.find(m => m.name === managementName);
  if (!foundMgt) return [];
  const foundOrg = foundMgt.organizations.find(o => o.name === orgName);
  if (!foundOrg) return [];
  const foundSubOrg = foundOrg.subOrganizations.find(so => so.name === subOrgName);
  if (!foundSubOrg) return [];
  return foundSubOrg.layer5 || [];
}

/**
 * Checks whether a position's 5-level organizational hierarchy exists in organizationHierarchy.json
 */
export function isPositionInHierarchy(p: {
  company: CompanyCode;
  management?: string;
  organization?: string;
  subOrganization?: string;
  layer5?: string;
}): boolean {
  const companyManagements = ORGANIZATION_HIERARCHY[p.company] || [];
  if (!p.management) return false;
  const foundMgt = companyManagements.find(m => m.name === p.management);
  if (!foundMgt) return false;

  if (!p.organization) return true;
  const foundOrg = foundMgt.organizations.find(o => o.name === p.organization);
  if (!foundOrg) return false;

  if (!p.subOrganization) return true;
  const foundSubOrg = foundOrg.subOrganizations.find(so => so.name === p.subOrganization);
  if (!foundSubOrg) return false;

  if (!p.layer5) return true;
  return (foundSubOrg.layer5 || []).includes(p.layer5);
}

/**
 * Build standard hierarchical breadcrumb string
 */
export function buildHierarchyBreadcrumb(parts: {
  management?: string;
  organization?: string;
  subOrganization?: string;
  layer5?: string;
}): string {
  const list = [parts.management, parts.organization, parts.subOrganization, parts.layer5].filter(Boolean);
  return list.join(' › ');
}
