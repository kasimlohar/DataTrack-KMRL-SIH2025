/**
 * Document Service
 * Handles all document-related database operations
 *
 * Features:
 * - Document CRUD with Supabase
 * - Advanced filtering and pagination
 * - Document versioning
 * - Content management (OCR results)
 * - Activity tracking
 * - Statistics and analytics
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

import { supabase } from '../config/database';
import type { Document, DocumentWithContent } from '../types/document.types';

interface CreateDocumentData {
  title: string;
  file_name: string;
  file_type: string;
  file_size: number;
  file_url: string;
  category: string;
  department: string;
  uploaded_by: string;
  status?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

interface DocumentFilters {
  category?: string;
  department?: string;
  status?: string;
  uploadedBy?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  tags?: string[];
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

class DocumentService {
  /**
   * Create a new document record in database
   *
   * @param data - Document creation data
   * @returns Created document
   */
  async createDocument(data: CreateDocumentData): Promise<Document> {
    console.log(`📝 Creating document record: ${data.title}`);

    const { data: document, error } = await supabase
      .from('document')
      .insert({
        title: data.title,
        original_filename: data.file_name,        // Map file_name → original_filename
        mime_type: data.file_type,                 // Map file_type → mime_type
        file_size: data.file_size,
        file_path: data.file_url,                  // Map file_url → file_path
        category: data.category,
        department: data.department,
        created_by: data.uploaded_by,              // Map uploaded_by → created_by
        processing_status: data.status || 'PENDING', // Map status → processing_status
        tags: data.tags || [],
        source_metadata: data.metadata || {},      // Map metadata → source_metadata
      })
      .select()
      .single();

    if (error) {
      console.error('❌ Failed to create document:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    console.log(`✅ Document record created: ${document.id}`);
    return document;
  }

  /**
   * Get documents with advanced filtering and pagination
   *
   * @param filters - Filter criteria
   * @returns Documents array and total count
   */
  async getDocuments(filters: DocumentFilters): Promise<{
    documents: DocumentWithContent[];
    total: number;
  }> {
    console.log(`🔍 Querying documents with filters:`, filters);

    // Build base query with joins
    let query = supabase
      .from('document')
      .select(`
        *,
        document_content (
          extracted_text,
          language_detected,
          ocr_confidence,
          page_count
        ),
        user:created_by (
          id,
          name,
          email,
          department,
          role
        )
      `, { count: 'exact' });

    // Apply category filter
    if (filters.category) {
      query = query.eq('category', filters.category);
    }

    // Apply department filter
    if (filters.department) {
      query = query.eq('department', filters.department);
    }

    // Apply status filter
    if (filters.status) {
      query = query.eq('processing_status', filters.status);
    }

    // Apply uploaded by filter
    if (filters.uploadedBy) {
      query = query.eq('created_by', filters.uploadedBy);
    }

    // Apply search filter (title or filename)
    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,original_filename.ilike.%${filters.search}%`);
    }

    // Apply date range filters
    if (filters.startDate) {
      query = query.gte('created_at', filters.startDate);
    }

    if (filters.endDate) {
      query = query.lte('created_at', filters.endDate);
    }

    // Apply tags filter (contains any of the tags)
    if (filters.tags && filters.tags.length > 0) {
      query = query.contains('tags', filters.tags);
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'created_at';
    const sortOrder = filters.sortOrder || 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    // Apply pagination
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;
    query = query.range(offset, offset + limit - 1);

    // Execute query
    const { data, error, count } = await query;

    if (error) {
      console.error('❌ Failed to fetch documents:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    console.log(`✅ Found ${count} documents (returning ${data?.length || 0})`);

    return {
      documents: data || [],
      total: count || 0
    };
  }

  /**
   * Get single document by ID with all related data
   *
   * @param id - Document ID
   * @returns Document with content, versions, compliance, etc.
   */
  async getDocumentById(id: string): Promise<DocumentWithContent | null> {
    console.log(`🔍 Fetching document by ID: ${id}`);

    const { data, error } = await supabase
      .from('document')
      .select(`
        *,
        document_content (*),
        user:created_by (
          id,
          name,
          email,
          department,
          role
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        console.log(`⚠️ Document not found: ${id}`);
        return null;
      }
      console.error('❌ Failed to fetch document:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    console.log(`✅ Document found: ${data.title}`);
    return data;
  }

  /**
   * Update document metadata
   * Creates version record for significant changes
   *
   * @param id - Document ID
   * @param updates - Fields to update
   * @param userId - User making the update
   * @returns Updated document
   */
  async updateDocument(
    id: string,
    updates: Partial<Document>,
    userId: string
  ): Promise<Document | null> {
    console.log(`✏️ Updating document ${id}`);

    // Get current document for version tracking
    const currentDoc = await this.getDocumentById(id);
    if (!currentDoc) {
      console.log(`⚠️ Document not found for update: ${id}`);
      return null;
    }

    // Update document
    const { data: updatedDoc, error } = await supabase
      .from('document')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('❌ Failed to update document:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    // Create version record if significant changes
    if (updates.title || updates.category || updates.status) {
      await this.createVersion(id, currentDoc, updates, userId);
    }

    console.log(`✅ Document updated: ${id}`);
    return updatedDoc;
  }

  /**
   * Delete document from database
   * Note: File deletion handled in controller
   *
   * @param id - Document ID
   */
  async deleteDocument(id: string): Promise<void> {
    console.log(`🗑️ Deleting document from database: ${id}`);

    const { error } = await supabase
      .from('document')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('❌ Failed to delete document:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    console.log(`✅ Document deleted from database: ${id}`);
  }

  /**
   * Save document content (OCR results)
   *
   * @param documentId - Document ID
   * @param content - Extracted content and metadata
   */
  async saveDocumentContent(
    documentId: string,
    content: {
      extracted_text: string;
      language?: string;
      page_count?: number;
      confidence_score?: number;
      entities?: any;
      metadata?: any;
    }
  ): Promise<void> {
    console.log(`💾 Saving document content for: ${documentId}`);

    const { error } = await supabase
      .from('document_content')
      .upsert({
        document_id: documentId,
        extracted_text: content.extracted_text,
        language: content.language || 'en',
        page_count: content.page_count || 1,
        confidence_score: content.confidence_score || 0,
        entities: content.entities || {},
        metadata: content.metadata || {},
        extracted_at: new Date().toISOString()
      });

    if (error) {
      console.error('❌ Failed to save document content:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    console.log(`✅ Document content saved: ${documentId}`);
  }

  /**
   * Update document classification from AI
   *
   * @param documentId - Document ID
   * @param classification - AI classification results
   */
  async updateClassification(
    documentId: string,
    classification: {
      category: string;
      subcategory?: string;
      confidence?: number;
      keywords?: string[];
    }
  ): Promise<void> {
    console.log(`🏷️ Updating classification for document: ${documentId}`);

    const { error } = await supabase
      .from('document')
      .update({
        category: classification.category,
        ai_classification: {
          category: classification.category,
          subcategory: classification.subcategory,
          confidence: classification.confidence,
          keywords: classification.keywords,
          classified_at: new Date().toISOString()
        },
        status: 'PROCESSED' // Update status after classification
      })
      .eq('id', documentId);

    if (error) {
      console.error('❌ Failed to update classification:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    console.log(`✅ Classification updated: ${documentId} → ${classification.category}`);
  }

  /**
   * Track user activity for audit trail
   *
   * @param userId - User ID
   * @param documentId - Document ID
   * @param action - Action type (VIEW, UPDATE, DELETE, etc.)
   */
  async trackActivity(
    userId: string,
    documentId: string,
    action: string
  ): Promise<void> {
    const { error } = await supabase
      .from('user_activity')
      .insert({
        user_id: userId,
        activity_type: action,
        document_id: documentId,
        timestamp: new Date().toISOString()
      });

    if (error) {
      // Don't throw - activity tracking failure shouldn't block main operation
      console.error('⚠️ Failed to track activity:', error);
    }
  }

  /**
   * Create version record for document changes
   *
   * @param documentId - Document ID
   * @param oldDoc - Previous document state
   * @param updates - Changes made
   * @param userId - User who made changes
   */
  private async createVersion(
    documentId: string,
    oldDoc: any,
    updates: any,
    userId: string
  ): Promise<void> {
    console.log(`📋 Creating version record for document: ${documentId}`);

    // Get current version number
    const { data: versions } = await supabase
      .from('document_version')
      .select('version_number')
      .eq('document_id', documentId)
      .order('version_number', { ascending: false })
      .limit(1);

    const versionNumber = versions && versions.length > 0
      ? versions[0].version_number + 1
      : 1;

    // Build change description
    const changes = Object.keys(updates)
      .map(key => `${key}: "${oldDoc[key]}" → "${updates[key]}"`)
      .join(', ');

    // Insert version record
    const { error } = await supabase
      .from('document_version')
      .insert({
        document_id: documentId,
        version_number: versionNumber,
        changes,
        changed_by: userId,
        changed_at: new Date().toISOString()
      });

    if (error) {
      console.error('⚠️ Failed to create version record:', error);
      // Don't throw - versioning failure shouldn't block update
    } else {
      console.log(`✅ Version ${versionNumber} created for document: ${documentId}`);
    }
  }

  /**
   * Get document statistics
   *
   * @param userId - Optional user ID to filter by
   * @returns Statistics object
   */
  async getStatistics(userId?: string): Promise<{
    total: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
    byDepartment: Record<string, number>;
  }> {
    console.log(`📊 Calculating document statistics${userId ? ` for user ${userId}` : ''}`);

    let query = supabase
      .from('document')
      .select('category, status, department');

    if (userId) {
      query = query.eq('uploaded_by', userId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('❌ Failed to fetch statistics:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    const stats = {
      total: data?.length || 0,
      byCategory: {} as Record<string, number>,
      byStatus: {} as Record<string, number>,
      byDepartment: {} as Record<string, number>
    };

    // Aggregate counts
    data?.forEach(doc => {
      stats.byCategory[doc.category] = (stats.byCategory[doc.category] || 0) + 1;
      stats.byStatus[doc.status] = (stats.byStatus[doc.status] || 0) + 1;
      stats.byDepartment[doc.department] = (stats.byDepartment[doc.department] || 0) + 1;
    });

    console.log(`✅ Statistics calculated: ${stats.total} total documents`);
    return stats;
  }
}

// Export singleton instance
export const documentService = new DocumentService();
