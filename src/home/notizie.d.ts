export function fa(iso: string): string;
export function notizie(id: string): Promise<{ articles: unknown[]; lastUpdated: string | null }>;
export function riempi(el: Element | null, promessa: Promise<unknown>, id: string, nome: string, quante?: number): void;
