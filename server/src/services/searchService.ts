/**
 * Search Service
 * Handles document search with full-text and semantic capabilities
 *
 * Features:
 * - Full-text search (PostgreSQL)
 * - Semantic search (AI-powered with Gemini)
 * - Tag-based search
 * - Search suggestions/autocomplete
 * - Advanced multi-criteria search
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '../config/database';
import type { DocumentWithContent } from '../types/document.types';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface SearchOptions {
  query: string;
  category?: string;
  department?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
  useSemanticSearch?: boolean;
}

class SearchService {
  /**
   * Full-text search in documents
   * Searches in title, filename, and document content
   *
   * @param options - Search criteria
   * @returns Documents and total count
   */
  async searchDocuments(options: SearchOptions): Promise<{
    documents: DocumentWithContent[];
    total: number;
  }> {
    const {
      query,
      category,
      department,
      startDate,
      endDate,
      limit = 20,
      offset = 0,
      useSemanticSearch = false
    } = options;

    console.log(`🔍 Searching documents: "${query}"`);

    // Use semantic search if requested and Gemini API key is available
    if (useSemanticSearch && process.env.GEMINI_API_KEY) {
      return this.semanticSearch(query, limit, offset);
    }

    // Build base query with joins
    let dbQuery = supabase
      .from('document')
      .select(`
        *,
        document_content (
          extracted_text,
          language_detected,
          ocr_confidence
        ),
        user:created_by (
          id,
          name,
          email
        )
      `, { count: 'exact' });

    // Full-text search on title, filename, and content
    if (query) {
      // Search in title and filename (direct columns)
      dbQuery = dbQuery.or(`title.ilike.%${query}%,original_filename.ilike.%${query}%`);
    }

    // Apply category filter
    if (category) {
      dbQuery = dbQuery.eq('category', category);
    }

    // Apply department filter
    if (department) {
      dbQuery = dbQuery.eq('department', department);
    }

    // Apply date range filters
    if (startDate) {
      dbQuery = dbQuery.gte('created_at', startDate);
    }

    if (endDate) {
      dbQuery = dbQuery.lte('created_at', endDate);
    }

    // Sort by relevance (most recent first for now)
    dbQuery = dbQuery
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Execute query
    const { data, error, count } = await dbQuery;

    if (error) {
      console.error('❌ Search failed:', error);
      throw new Error(`Database search error: ${error.message}`);
    }

    // Filter by content if query exists (for extracted text search)
    let results = data || [];
    if (query) {
      results = results.filter((doc: any) => {
        const titleMatch = doc.title?.toLowerCase().includes(query.toLowerCase());
        const fileNameMatch = doc.original_filename?.toLowerCase().includes(query.toLowerCase());
        const contentMatch = doc.document_content?.[0]?.extracted_text?.toLowerCase().includes(query.toLowerCase());
        return titleMatch || fileNameMatch || contentMatch;
      });
    }

    console.log(`✅ Found ${results.length} documents matching "${query}"`);

    return {
      documents: results,
      total: results.length
    };
  }

  /**
   * Semantic search using AI embeddings
   * Uses Gemini to understand intent and rank documents by relevance
   *
   * @param query - Natural language search query
   * @param limit - Max results
   * @param offset - Pagination offset
   * @returns Ranked documents
   */
  async semanticSearch(
    query: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{
    documents: DocumentWithContent[];
    total: number;
  }> {
    console.log(`🤖 Semantic search: "${query}"`);

    try {
      // Get all documents with content (limit to recent 100 for performance)
      const { data: allDocs, error } = await supabase
        .from('document')
        .select(`
          *,
          document_content (
            extracted_text,
            language
          ),
          user:created_by (
            id,
            name
          )
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      if (!allDocs || allDocs.length === 0) {
        console.log('⚠️ No documents found for semantic search');
        return { documents: [], total: 0 };
      }

      // Use Gemini to rank documents by relevance
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

      const prompt = `You are a document search assistant for KMRL (Kochi Metro Rail Limited).

User query: "${query}"

Available documents:
${allDocs.slice(0, 50).map((doc: any, i: number) => `
${i + 1}. Title: ${doc.title}
   Category: ${doc.category}
   Department: ${doc.department}
   Content: ${doc.document_content?.[0]?.extracted_text?.substring(0, 300) || 'No content'}
`).join('\n')}

Analyze the user's query and return a JSON array of document indices (1-based) ranked by relevance.
Only include documents that are relevant to the query (minimum 40% relevance).
Consider:
- Exact keyword matches
- Semantic similarity
- Document category/department matching query intent
- Context from document content

Return ONLY a JSON array of indices, no explanations.
Example: [3, 1, 15, 7]

If no documents are relevant, return an empty array: []`;

      const result = await model.generateContent(prompt);
      const response = result.response.text();

      // Parse AI response
      const cleanedResponse = response.replace(/```json|```/g, '').trim();
      let rankedIndices: number[] = [];

      try {
        rankedIndices = JSON.parse(cleanedResponse);
      } catch (parseError) {
        console.error('⚠️ Failed to parse AI response, falling back to standard search');
        return this.searchDocuments({ query, limit, offset, useSemanticSearch: false });
      }

      // Get ranked documents
      const rankedDocs = rankedIndices
        .map(idx => allDocs[idx - 1])
        .filter(Boolean)
        .slice(offset, offset + limit);

      console.log(`✅ Semantic search found ${rankedDocs.length} relevant documents`);

      return {
        documents: rankedDocs as DocumentWithContent[],
        total: rankedIndices.length
      };
    } catch (error) {
      console.error('❌ Semantic search error:', error);
      // Fallback to regular search if semantic search fails
      console.log('⚠️ Falling back to standard search');
      return this.searchDocuments({ query, limit, offset, useSemanticSearch: false });
    }
  }

  /**
   * Search by tags
   *
   * @param tags - Array of tags to search for
   * @returns Documents containing any of the tags
   */
  async searchByTags(tags: string[]): Promise<DocumentWithContent[]> {
    console.log(`🏷️ Searching by tags:`, tags);

    const { data, error } = await supabase
      .from('document')
      .select(`
        *,
        document_content (
          extracted_text,
          language
        ),
        user:created_by (
          id,
          name
        )
      `)
      .contains('tags', tags)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Tag search failed:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    console.log(`✅ Found ${data?.length || 0} documents with tags:`, tags);
    return data || [];
  }

  /**
   * Get search suggestions for autocomplete
   * Searches document titles for partial matches
   *
   * @param query - Partial query string
   * @param limit - Max suggestions
   * @returns Array of suggested titles
   */
  async getSearchSuggestions(query: string, limit: number = 5): Promise<string[]> {
    if (query.length < 2) return [];

    console.log(`💡 Getting suggestions for: "${query}"`);

    const { data, error } = await supabase
      .from('document')
      .select('title')
      .ilike('title', `%${query}%`)
      .limit(limit);

    if (error) {
      console.error('⚠️ Suggestions query failed:', error);
      return [];
    }

    const suggestions = data?.map(d => d.title) || [];
    console.log(`✅ Found ${suggestions.length} suggestions`);
    return suggestions;
  }

  /**
   * Advanced search with multiple criteria
   *
   * @param criteria - Complex search criteria
   * @returns Filtered documents
   */
  async advancedSearch(criteria: {
    title?: string;
    content?: string;
    category?: string[];
    department?: string[];
    uploadedBy?: string[];
    status?: string[];
    tags?: string[];
    dateRange?: { start: string; end: string };
    fileType?: string[];
    minConfidence?: number;
  }): Promise<DocumentWithContent[]> {
    console.log(`🔬 Advanced search with criteria:`, criteria);

    let query = supabase
      .from('document')
      .select(`
        *,
        document_content (
          extracted_text,
          language_detected,
          ocr_confidence
        ),
        user:created_by (
          id,
          name
        )
      `);

    // Apply title filter
    if (criteria.title) {
      query = query.ilike('title', `%${criteria.title}%`);
    }

    // Apply category filter
    if (criteria.category && criteria.category.length > 0) {
      query = query.in('category', criteria.category);
    }

    // Apply department filter
    if (criteria.department && criteria.department.length > 0) {
      query = query.in('department', criteria.department);
    }

    // Apply uploaded by filter
    if (criteria.uploadedBy && criteria.uploadedBy.length > 0) {
      query = query.in('created_by', criteria.uploadedBy);
    }

    // Apply status filter
    if (criteria.status && criteria.status.length > 0) {
      query = query.in('status', criteria.status);
    }

    // Apply tags filter
    if (criteria.tags && criteria.tags.length > 0) {
      query = query.contains('tags', criteria.tags);
    }

    // Apply date range filter
    if (criteria.dateRange) {
      query = query
        .gte('created_at', criteria.dateRange.start)
        .lte('created_at', criteria.dateRange.end);
    }

    // Apply file type filter
    if (criteria.fileType && criteria.fileType.length > 0) {
      query = query.in('file_type', criteria.fileType);
    }

    // Order by most recent
    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      console.error('❌ Advanced search failed:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    // Additional client-side filtering
    let results = data || [];

    // Filter by content if specified
    if (criteria.content) {
      results = results.filter((doc: any) =>
        doc.document_content?.[0]?.extracted_text?.toLowerCase().includes(criteria.content!.toLowerCase())
      );
    }

    // Filter by minimum confidence score
    if (criteria.minConfidence) {
      results = results.filter((doc: any) =>
        (doc.document_content?.[0]?.ocr_confidence || 0) >= criteria.minConfidence!
      );
    }

    console.log(`✅ Advanced search found ${results.length} documents`);
    return results;
  }
}

// Export singleton instance
export const searchService = new SearchService();
