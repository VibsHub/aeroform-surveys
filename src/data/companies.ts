import type { CompanyData } from './types';
import { MITSUBISHI } from './companies/mitsubishi';
import { PPG } from './companies/ppg';
import { SOLENIS } from './companies/solenis';
import { CELANESE } from './companies/celanese';

export const COMPANIES: CompanyData[] = [MITSUBISHI, PPG, SOLENIS, CELANESE];

export function getCompany(id: CompanyData['id']): CompanyData {
  const company = COMPANIES.find((c) => c.id === id);
  if (!company) throw new Error(`Unknown company id: ${id}`);
  return company;
}

export { MITSUBISHI, PPG, SOLENIS, CELANESE };
