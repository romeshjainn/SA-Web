/** Search contract. Providers search decrypted, in-memory data on the client only (Phase 05). */
export interface SearchResult {
  id: string;
  moduleId: string;
  recordType: string;
  title: string;
  subtitle?: string;
  href: string;
  /** Higher is better. */
  score: number;
  /** Character ranges in title to highlight. */
  highlights?: [number, number][];
}

export interface SearchQuery {
  text: string;
  moduleIds?: string[];
  limit?: number;
}

export interface SearchProvider {
  moduleId: string;
  search(query: SearchQuery): Promise<SearchResult[]> | SearchResult[];
}
