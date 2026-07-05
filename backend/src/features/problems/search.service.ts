import { Problem, IProblem } from '../problems/problem.model';
import { Cache } from '../../utils/cache';
import crypto from 'crypto';
import { logger } from '../../utils/logger';

interface SearchResult {
  _id: string;
  frontendId: number;
  title: string;
  slug: string;
  difficulty: string;
  topics: string[];
  acceptanceRate?: number;
  score?: number;
}

interface AutocompleteResult {
  type: 'problem' | 'topic' | 'company';
  label: string;
  value: string;
  frontendId?: number;
  difficulty?: string;
  problemId?: string;
}

export class SearchService {
  private hashQuery(query: string): string {
    return crypto.createHash('sha256').update(query.toLowerCase().trim()).digest('hex').slice(0, 16);
  }

  /**
   * Main search endpoint.
   * - If q is numeric → search by frontendId (highest priority)
   * - Else → text search + regex on topics/companies, ranked by relevance
   */
  public async search(q: string, limit: number = 10): Promise<SearchResult[]> {
    if (!q || q.trim().length === 0) return [];

    const normalizedQ = q.trim();
    const cacheKey = `search:${this.hashQuery(normalizedQ)}:limit:${limit}`;

    const cached = await Cache.get<SearchResult[]>(cacheKey);
    if (cached) return cached;

    let results: SearchResult[] = [];

    // ── Strategy 1: Numeric query → exact frontendId match ─────────────────
    if (/^\d+$/.test(normalizedQ)) {
      const numId = parseInt(normalizedQ, 10);
      const exactMatch = await Problem.findOne({ frontendId: numId })
        .select('frontendId title slug difficulty topics acceptanceRate')
        .lean();

      if (exactMatch) {
        results.push({
          _id: (exactMatch._id as any).toString(),
          frontendId: exactMatch.frontendId,
          title: exactMatch.title,
          slug: exactMatch.slug,
          difficulty: exactMatch.difficulty,
          topics: exactMatch.topics || [],
          acceptanceRate: exactMatch.acceptanceRate,
          score: 100,
        });

        // Also add prefix matches for the number
        const prefixMatches = await Problem.find({
          frontendId: { $gte: numId * 10, $lt: (numId + 1) * 10 },
          _id: { $ne: exactMatch._id },
        })
          .select('frontendId title slug difficulty topics acceptanceRate')
          .limit(limit - 1)
          .lean();

        for (const p of prefixMatches) {
          results.push({
            _id: (p._id as any).toString(),
            frontendId: p.frontendId,
            title: p.title,
            slug: p.slug,
            difficulty: p.difficulty,
            topics: p.topics || [],
            acceptanceRate: p.acceptanceRate,
            score: 80,
          });
        }
      }
    }

    // ── Strategy 2: Text search (title + description via MongoDB text index) ─
    if (results.length < limit) {
      try {
        const textResults = await Problem.find(
          { $text: { $search: normalizedQ } },
          { score: { $meta: 'textScore' } }
        )
          .select('frontendId title slug difficulty topics acceptanceRate')
          .sort({ score: { $meta: 'textScore' } })
          .limit(limit * 2) // Fetch extra to re-rank
          .lean();

        const existingIds = new Set(results.map((r) => r._id));

        for (const p of textResults) {
          const pid = (p._id as any).toString();
          if (!existingIds.has(pid)) {
            // Compute a rank score — title prefix matches rank higher
            const titleLower = p.title.toLowerCase();
            const queryLower = normalizedQ.toLowerCase();
            let score = 50; // base text score

            if (titleLower === queryLower) score = 90;
            else if (titleLower.startsWith(queryLower)) score = 75;
            else if (titleLower.includes(queryLower)) score = 60;

            results.push({
              _id: pid,
              frontendId: p.frontendId,
              title: p.title,
              slug: p.slug,
              difficulty: p.difficulty,
              topics: p.topics || [],
              acceptanceRate: p.acceptanceRate,
              score,
            });
            existingIds.add(pid);
          }
        }
      } catch (err) {
        logger.warn('Text search failed, falling back to regex', { err });
      }
    }

    // ── Strategy 3: Regex fallback on title (in case text index isn't populated) ─
    if (results.length < limit) {
      const regexResults = await Problem.find({
        title: { $regex: normalizedQ, $options: 'i' },
        _id: { $nin: results.map((r) => r._id) },
      })
        .select('frontendId title slug difficulty topics acceptanceRate')
        .limit(limit - results.length)
        .lean();

      for (const p of regexResults) {
        results.push({
          _id: (p._id as any).toString(),
          frontendId: p.frontendId,
          title: p.title,
          slug: p.slug,
          difficulty: p.difficulty,
          topics: p.topics || [],
          acceptanceRate: p.acceptanceRate,
          score: 40,
        });
      }
    }

    // ── Strategy 4: Topic/company matches ─────────────────────────────────
    if (results.length < limit) {
      const topicResults = await Problem.find({
        topics: { $regex: normalizedQ, $options: 'i' },
        _id: { $nin: results.map((r) => r._id) },
      })
        .select('frontendId title slug difficulty topics acceptanceRate')
        .limit(limit - results.length)
        .lean();

      for (const p of topicResults) {
        results.push({
          _id: (p._id as any).toString(),
          frontendId: p.frontendId,
          title: p.title,
          slug: p.slug,
          difficulty: p.difficulty,
          topics: p.topics || [],
          acceptanceRate: p.acceptanceRate,
          score: 30,
        });
      }
    }

    // Sort by score descending, then by frontendId ascending
    results.sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.frontendId - b.frontendId);
    results = results.slice(0, limit);

    // Cache for 5 minutes
    await Cache.set(cacheKey, results, 300);

    return results;
  }

  /**
   * Autocomplete — debounced, returns up to 5 suggestions.
   * Includes: problem title matches, topic matches, company matches.
   */
  public async autocomplete(prefix: string): Promise<AutocompleteResult[]> {
    if (!prefix || prefix.trim().length < 1) return [];

    const normalizedPrefix = prefix.trim();
    const cacheKey = `autocomplete:${this.hashQuery(normalizedPrefix)}`;

    const cached = await Cache.get<AutocompleteResult[]>(cacheKey);
    if (cached) return cached;

    const results: AutocompleteResult[] = [];

    // ── Problem numeric question number (frontendId) matches ─────────────
    if (/^\d+/.test(normalizedPrefix)) {
      const numPrefix = parseInt(normalizedPrefix.replace(/\D/g, ''), 10);
      if (!isNaN(numPrefix)) {
        // Exact match first
        const exactMatch = await Problem.findOne({ frontendId: numPrefix })
          .select('frontendId title difficulty _id')
          .lean();
        if (exactMatch) {
          results.push({
            type: 'problem',
            label: `${exactMatch.frontendId}. ${exactMatch.title}`,
            value: exactMatch.title,
            frontendId: exactMatch.frontendId,
            difficulty: exactMatch.difficulty,
            problemId: (exactMatch._id as any).toString(),
          });
        }

        // Prefix matches (e.g. if user typed "1", match 10-19 up to limit)
        const prefixMatches = await Problem.find({
          frontendId: { $gte: numPrefix * 10, $lt: (numPrefix + 1) * 10 },
          _id: { $ne: exactMatch?._id },
        })
          .select('frontendId title difficulty _id')
          .limit(5 - results.length)
          .lean();

        for (const p of prefixMatches) {
          results.push({
            type: 'problem',
            label: `${p.frontendId}. ${p.title}`,
            value: p.title,
            frontendId: p.frontendId,
            difficulty: p.difficulty,
            problemId: (p._id as any).toString(),
          });
        }
      }
    }

    // ── Problem title prefix matches ─────────────────────────────────────
    if (results.length < 5) {
      const titleQuery = normalizedPrefix.replace(/^(\d+\.\s*)+/, '').trim();
      if (titleQuery.length > 0) {
        const titleMatches = await Problem.find({
          title: { $regex: `^${titleQuery}`, $options: 'i' },
          _id: { $nin: results.map((r) => r.problemId).filter(Boolean) },
        })
          .select('frontendId title difficulty _id')
          .limit(5 - results.length)
          .lean();

        for (const p of titleMatches) {
          results.push({
            type: 'problem',
            label: `${p.frontendId}. ${p.title}`,
            value: p.title,
            frontendId: p.frontendId,
            difficulty: p.difficulty,
            problemId: (p._id as any).toString(),
          });
        }
      }
    }

    // ── Topic matches ─────────────────────────────────────────────────────
    if (results.length < 5) {
      // Get distinct topics that match prefix
      const topicMatches = await Problem.distinct('topics', {
        topics: { $regex: `^${normalizedPrefix}`, $options: 'i' },
      });

      for (const topic of topicMatches.slice(0, 5 - results.length)) {
        if (!results.find((r) => r.value === topic)) {
          results.push({
            type: 'topic',
            label: `Topic: ${topic}`,
            value: topic,
          });
        }
      }
    }

    // ── Company matches ───────────────────────────────────────────────────
    if (results.length < 5) {
      const companyMatches = await Problem.distinct('companies', {
        companies: { $regex: `^${normalizedPrefix}`, $options: 'i' },
      });

      for (const company of companyMatches.slice(0, 5 - results.length)) {
        if (!results.find((r) => r.value === company)) {
          results.push({
            type: 'company',
            label: `Company: ${company}`,
            value: company,
          });
        }
      }
    }

    // Cache for 2 minutes
    await Cache.set(cacheKey, results, 120);

    return results.slice(0, 5);
  }
}

export const searchService = new SearchService();
