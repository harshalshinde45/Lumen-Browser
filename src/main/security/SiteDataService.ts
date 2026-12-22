import { session } from 'electron';
import type { CookieDomainSummary } from '@shared/types';

export class SiteDataService {
  private readonly partition: string;

  constructor(partition: string) {
    this.partition = partition;
  }

  public async listCookieDomains(): Promise<CookieDomainSummary[]> {
    const ses = session.fromPartition(this.partition);
    const cookies = await ses.cookies.get({});
    const counts = new Map<string, number>();
    for (const c of cookies) {
      const domain = (c.domain || 'unknown').replace(/^\./, '');
      counts.set(domain, (counts.get(domain) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count);
  }

  public async clearDomainCookies(targetDomain: string): Promise<CookieDomainSummary[]> {
    const ses = session.fromPartition(this.partition);
    const cookies = await ses.cookies.get({});
    const cleanTarget = targetDomain.replace(/^\./, '').toLowerCase();

    for (const c of cookies) {
      const domain = (c.domain || '').replace(/^\./, '').toLowerCase();
      if (domain === cleanTarget || domain.endsWith(`.${cleanTarget}`)) {
        const protocol = c.secure ? 'https' : 'http';
        const url = `${protocol}://${domain}${c.path || '/'}`;
        await ses.cookies.remove(url, c.name).catch(() => {});
      }
    }
    return this.listCookieDomains();
  }

  public async clearAllSiteData(): Promise<void> {
    const ses = session.fromPartition(this.partition);
    await Promise.all([ses.clearStorageData(), ses.clearCache()]);
  }
}
