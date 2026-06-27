import { Problem, IProblem } from './problem.model';
import { User } from '../users/user.model';
import { Submission } from '../submissions/submission.model';
import { Testcase } from './testcase.model';
import { NotFoundError } from '../../shared/errors';
import { ProblemListQuery } from './problem.validation';
import { PaginatedResponse } from '../../shared/validators/pagination.validator';
import mongoose from 'mongoose';
import { Cache } from '../../utils/cache';

export class ProblemService {
  /**
   * Fetches paginated problems with optional filters and sorting.
   */
  public async getProblems(query: ProblemListQuery): Promise<PaginatedResponse<IProblem>> {
    const { page, limit, difficulty, search, topics, companies, status, is_premium, sort } = query;
    const skip = (page - 1) * limit;

    // Cache key for problem list
    const cacheKey = `problems:page:${page}:limit:${limit}:diff:${difficulty || 'all'}:search:${search || 'none'}:topics:${topics || 'all'}:companies:${companies || 'all'}:status:${status || 'all'}:premium:${is_premium || 'all'}:sort:${sort || 'none'}`;
    const cachedData = await Cache.get<PaginatedResponse<IProblem>>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    const filter: any = {};
    if (difficulty) filter.difficulty = difficulty;
    if (status) filter.status = status;
    if (is_premium !== undefined) filter.is_premium = is_premium === 'true';
    if (topics) {
      const topicArray = Array.isArray(topics) ? topics : [topics];
      filter.topics = { $in: topicArray };
    }
    if (companies) {
      const companyArray = Array.isArray(companies) ? companies : [companies];
      filter.companies = { $in: companyArray };
    }
    
    if (search) {
      filter.$text = { $search: search }; // Using text index for search
    }

    // Parse sort param: '-difficulty' → { difficulty: -1 }, 'acceptance_rate' → { acceptance_rate: 1 }
    const ALLOWED_SORT_FIELDS = ['frontend_id', 'difficulty', 'acceptance_rate', 'title', 'total_submissions'];
    let sortObj: Record<string, 1 | -1> = { frontend_id: 1 }; // default sort
    if (sort) {
      const isDescending = sort.startsWith('-');
      const fieldName = isDescending ? sort.slice(1) : sort;
      if (ALLOWED_SORT_FIELDS.includes(fieldName)) {
        sortObj = { [fieldName]: isDescending ? -1 : 1 };
      }
    }

    const [data, total] = await Promise.all([
      Problem.find(filter)
        .select('-run_test -solution -code_snippets') // Avoid large payloads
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
   */
  public async getProblemById(problemId: string, userId?: string) {
    const cacheKey = `problem:${problemId}`;
    let problem = await Cache.get<any>(cacheKey);

    if (!problem) {
      problem = await Problem.findById(problemId).select('-run_test').lean();
      if (!problem) {
        throw new NotFoundError('Problem');
      }
      await Cache.set(cacheKey, problem, 600); // 10 minutes
    }

    let userStatus = { status: 'NotAttempted', code: null as string | null, language: null as string | null };

    if (userId) {
      const user = await User.findById(userId).lean();
      if (user) {
        const solvedProblem = user.solvedProblems.find(
          (sp) => sp.problemId.toString() === problemId
        );

        if (solvedProblem && solvedProblem.submissions.length > 0) {
          // Get the latest submission
          const lastSubmissionId = solvedProblem.submissions[solvedProblem.submissions.length - 1];
          // We need Submission model for this, but since it's a circular dependency in a way, 
          // we use mongoose.model directly to fetch it or rely on the imported Submission model.
          const SubmissionModel = mongoose.model('Submission');
          const lastSubmission = await SubmissionModel.findById(lastSubmissionId).lean() as any;
          
          if (lastSubmission) {
            userStatus = {
              status: lastSubmission.status,
              code: lastSubmission.code,
              language: lastSubmission.language,
            };
          }
        }
      }
    }

    const sampleTestcases = await Testcase.find({ problemId: problem._id, is_sample: true, is_active: true })
      .sort({ order: 1 })
      .select('input expected_output explanation')
      .lean();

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
    const problem = await Problem.create(data);
    await this.invalidateProblemCache();
    return problem;
  }

  public async updateProblem(id: string, data: any) {
    const problem = await Problem.findByIdAndUpdate(id, data, { new: true });
    if (!problem) throw new NotFoundError('Problem');
    await this.invalidateProblemCache(id);
    return problem;
  }

  public async deleteProblem(id: string) {
    const problem = await Problem.findByIdAndUpdate(id, { status: 'archived' }, { new: true });
    if (!problem) throw new NotFoundError('Problem');
    await this.invalidateProblemCache(id);
    return problem;
  }

  public async createTestcase(problemId: string, data: any) {
    const testcase = await Testcase.create({ ...data, problemId });
    await this.invalidateProblemCache(problemId);
    return testcase;
  }

  public async updateTestcase(problemId: string, testcaseId: string, data: any) {
    const testcase = await Testcase.findOneAndUpdate({ _id: testcaseId, problemId }, data, { new: true });
    if (!testcase) throw new NotFoundError('Testcase');
    await this.invalidateProblemCache(problemId);
    return testcase;
  }

  public async deleteTestcase(problemId: string, testcaseId: string) {
    const testcase = await Testcase.findOneAndDelete({ _id: testcaseId, problemId });
    if (!testcase) throw new NotFoundError('Testcase');
    await this.invalidateProblemCache(problemId);
    return testcase;
  }
}

export const problemService = new ProblemService();
