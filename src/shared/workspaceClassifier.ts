import type { TabState, WorkspaceItem } from './types';
import { isInternalUrl } from './url';

export interface WorkspaceMoveSuggestion {
  tabId: string;
  tabTitle: string;
  tabUrl: string;
  fromWorkspaceId: string;
  toWorkspaceId: string;
  toWorkspaceLabel: string;
  reason: string;
}

interface DomainRule {
  workspaceKeywords: string[];
  hostPatterns: RegExp[];
  titlePatterns: RegExp[];
  reason: string;
}

const RULES: DomainRule[] = [
  {
    workspaceKeywords: ['work', 'dev', 'code', 'engineering'],
    hostPatterns: [
      /github\.com$/i,
      /gitlab\.com$/i,
      /stackoverflow\.com$/i,
      /npmjs\.com$/i,
      /vercel\.com$/i,
      /linear\.app$/i,
      /jira\./i,
      /notion\.so$/i,
      /figma\.com$/i,
      /localhost$/i,
      /^127\.0\.0\.1$/,
    ],
    titlePatterns: [/\bpull request\b/i, /\bcommit\b/i, /\bapi reference\b/i, /\bdocumentation\b/i],
    reason: 'Developer / work tool',
  },
  {
    workspaceKeywords: ['study', 'learn', 'research', 'docs', 'school'],
    hostPatterns: [
      /wikipedia\.org$/i,
      /arxiv\.org$/i,
      /coursera\.org$/i,
      /khanacademy\.org$/i,
      /developer\.mozilla\.org$/i,
      /edx\.org$/i,
      /scholar\.google\./i,
      /leetcode\.com$/i,
    ],
    titlePatterns: [/\btutorial\b/i, /\bcourse\b/i, /\blecture\b/i, /\bstudy\b/i, /\bresearch\b/i],
    reason: 'Learning & reference material',
  },
  {
    workspaceKeywords: ['entertainment', 'media', 'video', 'music'],
    hostPatterns: [
      /youtube\.com$/i,
      /youtu\.be$/i,
      /netflix\.com$/i,
      /twitch\.tv$/i,
      /spotify\.com$/i,
      /soundcloud\.com$/i,
      /primevideo\.com$/i,
    ],
    titlePatterns: [/\bwatch\b/i, /\bplaylist\b/i, /\bepisode\b/i, /\btrailer\b/i],
    reason: 'Media & streaming',
  },
  {
    workspaceKeywords: ['shopping', 'shop', 'store'],
    hostPatterns: [
      /amazon\./i,
      /ebay\./i,
      /flipkart\.com$/i,
      /etsy\.com$/i,
      /walmart\.com$/i,
      /bestbuy\.com$/i,
    ],
    titlePatterns: [/\bcart\b/i, /\bcheckout\b/i, /\bprice\b/i],
    reason: 'Shopping & storefront',
  },
  {
    workspaceKeywords: ['social', 'chat', 'community'],
    hostPatterns: [
      /reddit\.com$/i,
      /x\.com$/i,
      /twitter\.com$/i,
      /linkedin\.com$/i,
      /instagram\.com$/i,
      /discord\.com$/i,
      /news\.ycombinator\.com$/i,
    ],
    titlePatterns: [/\bfeed\b/i, /\bmessages\b/i],
    reason: 'Social & community',
  },
];

function findMatchingWorkspace(workspaces: WorkspaceItem[], keywords: string[]): WorkspaceItem | null {
  for (const ws of workspaces) {
    const lower = `${ws.id} ${ws.label}`.toLowerCase();
    if (keywords.some((k) => lower.includes(k))) {
      return ws;
    }
  }
  return null;
}

/**
 * Produces deterministic, explainable workspace organization suggestions for open tabs.
 * Never mutates tab state directly — caller must present suggestions for explicit user approval.
 */
export function suggestWorkspaceOrganization(
  tabs: TabState[],
  workspaces: WorkspaceItem[]
): WorkspaceMoveSuggestion[] {
  const suggestions: WorkspaceMoveSuggestion[] = [];

  for (const tab of tabs) {
    if (!tab.url || isInternalUrl(tab.url)) continue;
    let host = '';
    try {
      host = new URL(tab.url).hostname.toLowerCase();
    } catch {
      continue;
    }

    for (const rule of RULES) {
      const hostHit = rule.hostPatterns.some((re) => re.test(host));
      const titleHit = !hostHit && rule.titlePatterns.some((re) => re.test(tab.title || ''));
      if (!hostHit && !titleHit) continue;

      const targetWs = findMatchingWorkspace(workspaces, rule.workspaceKeywords);
      if (targetWs && targetWs.id !== tab.workspaceId) {
        suggestions.push({
          tabId: tab.id,
          tabTitle: tab.title || host,
          tabUrl: tab.url,
          fromWorkspaceId: tab.workspaceId,
          toWorkspaceId: targetWs.id,
          toWorkspaceLabel: targetWs.label,
          reason: rule.reason,
        });
      }
      break;
    }
  }

  return suggestions;
}
