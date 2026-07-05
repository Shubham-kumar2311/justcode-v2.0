import { Problem, IProblem } from './problem.model';
import { Testcase } from './testcase.model';
import { NotFoundError } from '../../shared/errors';
import { ProblemListQuery, ProblemMetadataInput } from './problem.validation';
import { PaginatedResponse } from '../../shared/validators/pagination.validator';
import { Cache } from '../../utils/cache';

export class ProblemService {
  /**
   * Fetches paginated problems with optional filters and sorting.
   */
  public async getProblems(query: ProblemListQuery): Promise<PaginatedResponse<IProblem>> {
    const { page, limit, difficulty, search, topics, companies, status, isPremium, sort } = query;
    const skip = (page - 1) * limit;

    // Cache key for problem list
    const cacheKey = `problems:page:${page}:limit:${limit}:diff:${difficulty || 'all'}:search:${search || 'none'}:topics:${topics || 'all'}:companies:${companies || 'all'}:status:${status || 'all'}:premium:${isPremium || 'all'}:sort:${sort || 'none'}`;
    const cachedData = await Cache.get<PaginatedResponse<IProblem>>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    const filter: any = {};
    if (difficulty) filter.difficulty = difficulty;
    if (status && status !== 'all') {
      filter.status = status;
    } else if (!status) {
      filter.status = 'published';
    }
    if (isPremium !== undefined) filter.isPremium = isPremium === 'true';
    if (topics) {
      const topicArray = Array.isArray(topics) ? topics : [topics];
      filter.topics = { $in: topicArray };
    }
    if (companies) {
      const companyArray = Array.isArray(companies) ? companies : [companies];
      filter.companies = { $in: companyArray };
    }
    
    if (search) {
      const trimmedSearch = search.trim();
      if (/^\d+$/.test(trimmedSearch)) {
        const numVal = parseInt(trimmedSearch, 10);
        filter.$or = [
          { frontendId: numVal },
          { frontendId: { $gte: numVal * 10, $lt: (numVal + 1) * 10 } },
          { frontendId: { $gte: numVal * 100, $lt: (numVal + 1) * 100 } }
        ];
      } else {
        filter.$text = { $search: search }; // Using text index for search
      }
    }

    // Parse sort param: '-difficulty' → { difficulty: -1 }, 'acceptanceRate' → { acceptanceRate: 1 }
    const ALLOWED_SORT_FIELDS = ['frontendId', 'difficulty', 'acceptanceRate', 'title', 'totalSubmissions'];
    let sortObj: Record<string, 1 | -1> = { frontendId: 1 }; // default sort
    if (sort) {
      const isDescending = sort.startsWith('-');
      const fieldName = isDescending ? sort.slice(1) : sort;
      if (ALLOWED_SORT_FIELDS.includes(fieldName)) {
        sortObj = { [fieldName]: isDescending ? -1 : 1 };
      }
    }

    const [data, total] = await Promise.all([
      Problem.find(filter)
        .select('-solution -codeSnippets') // Avoid large payloads
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Problem.countDocuments(filter),
    ]);

    const result = {
      data: data as unknown as IProblem[],
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };

    // Cache for 5 minutes (300 seconds)
    await Cache.set(cacheKey, result, 300);

    return result;
  }

  /**
   * Fetches a single problem by ID.
   * If userId is provided, also calculates the user's status for this problem.
   * If contestId is provided, redacts hints to prevent cheating.
   */
  public async getProblemById(problemId: string, userId?: string, contestId?: string) {
    const cacheKey = `problem:${problemId}`;
    let problem = await Cache.get<any>(cacheKey);

    if (!problem) {
      problem = await Problem.findById(problemId).lean();
      if (!problem) {
        throw new NotFoundError('Problem');
      }
      await Cache.set(cacheKey, problem, 600); // 10 minutes
    }

    if (contestId && problem.hints) {
      // Redact hints if accessed in contest mode
      const redactedProblem = JSON.parse(JSON.stringify(problem));
      delete redactedProblem.hints;
      problem = redactedProblem;
    }

    let userStatus = { status: 'NotAttempted', code: null as string | null, language: null as string | null };

    if (userId) {
      const { Submission } = await import('../submissions/submission.model');
      
      const lastSubmission = await Submission.findOne({ userId, problemId })
        .sort({ submittedAt: -1 })
        .select('status code language')
        .lean();

      if (lastSubmission) {
        userStatus = {
          status: lastSubmission.status,
          code: lastSubmission.code,
          language: lastSubmission.language,
        };
      }
    }

    const testcaseDoc = await Testcase.findOne({ problemId: problem._id, isActive: true })
      .select('sampleTests')
      .lean();

    const sampleTestcases = testcaseDoc?.sampleTests?.map((tc: any) => ({
      _id: tc._id,
      input: tc.input,
      expectedOutput: tc.output,
      explanation: tc.explanation,
    })) || [];

    return { problem, sampleTestcases, userStatus };
  }

  /**
   * Invalidates caches for problems. Should be called after create/update/delete.
   */
  public async invalidateProblemCache(problemId?: string) {
    if (problemId) {
      await Cache.del(`problem:${problemId}`);
    }
    await Cache.flush('problems:page:*');
  }

  public async createProblem(data: any) {
    if (!data.id && data.frontendId) data.id = data.frontendId;
    if (!data.frontendId && data.id) data.frontendId = data.id;
    if (!data.slug && data.title) {
      data.slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }
    const problem = await Problem.create(data);
    await this.invalidateProblemCache();
    return problem;
  }

  public async updateProblem(id: string, data: any) {
    const { id: _, frontendId: __, slug: ___, _id: ____, ...updateData } = data;
    const problem = await Problem.findByIdAndUpdate(id, updateData, { new: true });
    if (!problem) throw new NotFoundError('Problem');
    await this.invalidateProblemCache(id);
    return problem;
  }

  public async getTestcases(problemId: string) {
    const testcaseDoc = await Testcase.findOne({ problemId }).lean();
    if (!testcaseDoc) {
      return { sampleTests: [], hiddenTests: [] };
    }
    return {
      sampleTests: testcaseDoc.sampleTests || [],
      hiddenTests: testcaseDoc.hiddenTests || [],
    };
  }

  public async deleteProblem(id: string) {
    const problem = await Problem.findByIdAndUpdate(id, { status: 'archived' }, { new: true });
    if (!problem) throw new NotFoundError('Problem');
    await this.invalidateProblemCache(id);
    return problem;
  }

  public async createTestcase(problemId: string, data: any) {
    let testcaseDoc = await Testcase.findOne({ problemId });
    if (!testcaseDoc) {
      testcaseDoc = await Testcase.create({ problemId, sampleTests: [], hiddenTests: [] });
    }
    const newTest = {
      input: data.input,
      output: data.expectedOutput,
      explanation: data.explanation,
    };
    if (data.isSample) {
      testcaseDoc.sampleTests.push(newTest as any);
    } else {
      testcaseDoc.hiddenTests.push(newTest as any);
    }
    await testcaseDoc.save();
    await this.invalidateProblemCache(problemId);
    return testcaseDoc;
  }

  public async updateTestcase(problemId: string, testcaseId: string, data: any) {
    const testcaseDoc = await Testcase.findOne({ problemId });
    if (!testcaseDoc) throw new NotFoundError('Testcase');

    const tcSample = testcaseDoc.sampleTests.id(testcaseId);
    const tcHidden = testcaseDoc.hiddenTests.id(testcaseId);
    let tc = tcSample || tcHidden;
    
    if (!tc) throw new NotFoundError('Testcase');

    if (data.input !== undefined) tc.input = data.input;
    if (data.expectedOutput !== undefined) tc.output = data.expectedOutput;
    if (data.explanation !== undefined) tc.explanation = data.explanation;
    
    const wasSample = tcSample != null;
    if (data.isSample !== undefined && data.isSample !== wasSample) {
      const tcData = {
        input: tc.input,
        output: tc.output,
        explanation: tc.explanation,
      };
      if (data.isSample) {
        testcaseDoc.hiddenTests.pull({ _id: testcaseId });
        testcaseDoc.sampleTests.push(tcData as any);
      } else {
        testcaseDoc.sampleTests.pull({ _id: testcaseId });
        testcaseDoc.hiddenTests.push(tcData as any);
      }
    }

    await testcaseDoc.save();
    await this.invalidateProblemCache(problemId);
    return testcaseDoc;
  }

  public async deleteTestcase(problemId: string, testcaseId: string) {
    const testcaseDoc = await Testcase.findOne({ problemId });
    if (!testcaseDoc) throw new NotFoundError('Testcase');

    testcaseDoc.sampleTests.pull({ _id: testcaseId });
    testcaseDoc.hiddenTests.pull({ _id: testcaseId });

    await testcaseDoc.save();
    await this.invalidateProblemCache(problemId);
    return testcaseDoc;
  }

  /**
   * Upserts execution metadata on an existing problem.
   *
   * - Stores the 8-field metadata sub-document.
   * - Merges codeSnippets into the problem's existing Map (overwrites per-language).
   * - Invalidates the problem cache so the next read gets fresh data.
   */
  public async upsertMetadata(problemId: string, payload: ProblemMetadataInput) {
    const problem = await Problem.findById(problemId);
    if (!problem) throw new NotFoundError('Problem');

    // Store the metadata sub-document (exclude codeSnippets — stored separately)
    const { codeSnippets, ...metadataFields } = payload;
    problem.metadata = metadataFields as any;

    // Merge codeSnippets into the existing Map
    for (const [lang, snippet] of Object.entries(codeSnippets)) {
      if (snippet) problem.codeSnippets.set(lang, snippet);
    }

    await problem.save();
    await this.invalidateProblemCache(problemId);
    return problem;
  }
}

export const problemService = new ProblemService();
