/**
 * Search Routes
 * API endpoints for document search functionality
 *
 * Endpoints:
 * - GET /search - Full-text search
 * - GET /search/semantic - AI-powered semantic search
 * - GET /search/suggestions - Autocomplete suggestions
 * - POST /search/advanced - Complex multi-criteria search
 * - POST /search/tags - Search by tags
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

import { NextFunction, Response, Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { searchService } from '../services/searchService';
import { AuthRequest } from '../types/auth';

const router = Router();

/**
 * GET /api/search
 * Full-text search in documents
 *
 * Query params:
 * - q: Search query string (required)
 * - category: Filter by category
 * - department: Filter by department
 * - startDate: Filter from date (ISO 8601)
 * - endDate: Filter to date (ISO 8601)
 * - limit: Results per page (default: 20)
 * - offset: Pagination offset (default: 0)
 *
 * @example GET /api/search?q=safety%20report&category=SAFETY&limit=10
 */
router.get('/', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const {
      q,
      category,
      department,
      startDate,
      endDate,
      limit,
      offset
    } = req.query;

    // Validate required query parameter
    if (!q || typeof q !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required'
      });
    }

    console.log(`🔍 Search request: "${q}" by user ${req.user?.userId}`);

    // Perform search
    const result = await searchService.searchDocuments({
      query: q,
      category: category as string | undefined,
      department: department as string | undefined,
      startDate: startDate as string | undefined,
      endDate: endDate as string | undefined,
      limit: limit ? parseInt(limit as string) : 20,
      offset: offset ? parseInt(offset as string) : 0,
      useSemanticSearch: false
    });

    res.json({
      success: true,
      data: result.documents,
      total: result.total,
      query: q
    });
  } catch (error) {
    console.error('❌ Search error:', error);
    next(error);
  }
});

/**
 * GET /api/search/semantic
 * AI-powered semantic search using Gemini
 *
 * Query params:
 * - q: Natural language search query (required)
 * - limit: Results per page (default: 20)
 * - offset: Pagination offset (default: 0)
 *
 * @example GET /api/search/semantic?q=show%20me%20all%20urgent%20safety%20documents
 */
router.get('/semantic', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { q, limit, offset } = req.query;

    // Validate required query parameter
    if (!q || typeof q !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required'
      });
    }

    console.log(`🤖 Semantic search request: "${q}" by user ${req.user?.userId}`);

    // Check if Gemini API key is configured
    if (!process.env.GEMINI_API_KEY) {
      console.warn('⚠️ GEMINI_API_KEY not configured, falling back to standard search');
      const result = await searchService.searchDocuments({
        query: q,
        limit: limit ? parseInt(limit as string) : 20,
        offset: offset ? parseInt(offset as string) : 0,
        useSemanticSearch: false
      });

      return res.json({
        success: true,
        data: result.documents,
        total: result.total,
        query: q,
        message: 'Semantic search unavailable, using standard search'
      });
    }

    // Perform semantic search
    const result = await searchService.semanticSearch(
      q,
      limit ? parseInt(limit as string) : 20,
      offset ? parseInt(offset as string) : 0
    );

    res.json({
      success: true,
      data: result.documents,
      total: result.total,
      query: q,
      searchType: 'semantic'
    });
  } catch (error) {
    console.error('❌ Semantic search error:', error);
    next(error);
  }
});

/**
 * GET /api/search/suggestions
 * Get autocomplete suggestions based on document titles
 *
 * Query params:
 * - q: Partial query string (required, min 2 chars)
 * - limit: Max suggestions (default: 5)
 *
 * @example GET /api/search/suggestions?q=saf&limit=5
 */
router.get('/suggestions', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { q, limit } = req.query;

    // Validate query parameter
    if (!q || typeof q !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required'
      });
    }

    if (q.length < 2) {
      return res.json({
        success: true,
        data: [],
        message: 'Query must be at least 2 characters'
      });
    }

    console.log(`💡 Suggestions request: "${q}" by user ${req.user?.userId}`);

    // Get suggestions
    const suggestions = await searchService.getSearchSuggestions(
      q,
      limit ? parseInt(limit as string) : 5
    );

    res.json({
      success: true,
      data: suggestions
    });
  } catch (error) {
    console.error('❌ Suggestions error:', error);
    next(error);
  }
});

/**
 * POST /api/search/advanced
 * Advanced multi-criteria search
 *
 * Request body:
 * {
 *   title?: string,
 *   content?: string,
 *   category?: string[],
 *   department?: string[],
 *   uploadedBy?: string[],
 *   status?: string[],
 *   tags?: string[],
 *   dateRange?: { start: string, end: string },
 *   fileType?: string[],
 *   minConfidence?: number
 * }
 *
 * @example POST /api/search/advanced
 * {
 *   "category": ["SAFETY", "ENGINEERING"],
 *   "dateRange": { "start": "2025-01-01", "end": "2025-12-31" },
 *   "minConfidence": 0.8
 * }
 */
router.post('/advanced', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const criteria = req.body;

    console.log(`🔬 Advanced search request by user ${req.user?.userId}:`, criteria);

    // Validate at least one criteria is provided
    if (!criteria || Object.keys(criteria).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one search criteria is required'
      });
    }

    // Perform advanced search
    const documents = await searchService.advancedSearch(criteria);

    res.json({
      success: true,
      data: documents,
      total: documents.length,
      criteria
    });
  } catch (error) {
    console.error('❌ Advanced search error:', error);
    next(error);
  }
});

/**
 * POST /api/search/tags
 * Search documents by tags
 *
 * Request body:
 * {
 *   tags: string[] (required)
 * }
 *
 * @example POST /api/search/tags
 * { "tags": ["urgent", "safety", "inspection"] }
 */
router.post('/tags', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { tags } = req.body;

    // Validate tags parameter
    if (!tags || !Array.isArray(tags) || tags.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Tags array is required and must not be empty'
      });
    }

    console.log(`🏷️ Tag search request: ${tags.join(', ')} by user ${req.user?.userId}`);

    // Perform tag search
    const documents = await searchService.searchByTags(tags);

    res.json({
      success: true,
      data: documents,
      total: documents.length,
      tags
    });
  } catch (error) {
    console.error('❌ Tag search error:', error);
    next(error);
  }
});

export default router;
