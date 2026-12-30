export type CompanyStatus =
  | 'Active'
  | 'Amalgamated'
  | 'Strike Off'
  | 'Under Liquidation';

export interface Company {
  companyNumber: string;
  name: string;
  oldName: string;
  state: string;
  incorporated: string;
  status: CompanyStatus;
  paidUpCapitalInr: number;
  // Precomputed fields for fast search & similarity scoring
  rootBrand: string;
  sector: string;
  normalizedName: string;
  normalizedOldName: string;
  normalizedCin: string;
  nameTokens: string[];
  oldNameTokens: string[];
  phoneticNameTokens: string[];
  phoneticOldNameTokens: string[];
}

export type MatchKind =
  | 'exact_cin'
  | 'partial_cin'
  | 'exact_name'
  | 'name_match'
  | 'old_name_match'
  | 'fuzzy_name'
  | 'fuzzy_old_name'
  | 'fuzzy_cin'
  | 'same_brand'
  | 'old_name_link';

export interface ScoredCompany {
  company: Company;
  score: number;
  kind: MatchKind;
  matchLabel: string;
  matchedField: 'name' | 'old_name' | 'company_number';
}

export interface SearchResults {
  exactMatches: ScoredCompany[];
  similarMatches: ScoredCompany[];
  didYouMean: string[];
  hiddenByFiltersCount: number;
  isTypoRecovery: boolean;
}

export interface RelatedCompany {
  company: Company;
  reason: string;
  priority: number;
}

export type SortField =
  | 'relevance'
  | 'name'
  | 'incorporated'
  | 'paidUpCapitalInr'
  | 'state'
  | 'status';

export type SortDirection = 'asc' | 'desc';
