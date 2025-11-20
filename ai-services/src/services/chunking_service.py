"""
Text Chunking Service for RAG
Splits documents into overlapping chunks for vector embeddings
"""

import logging
from typing import List, Dict, Any

logger = logging.getLogger(__name__)


class ChunkingService:
    """Service for splitting text into chunks"""
    
    def __init__(
        self,
        chunk_size: int = 600,
        chunk_overlap: int = 100
    ):
        """
        Initialize chunking service
        
        Args:
            chunk_size: Target size of each chunk in characters
            chunk_overlap: Number of overlapping characters between chunks
        """
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        logger.info(f"✅ Chunking service initialized (size: {chunk_size}, overlap: {chunk_overlap})")
    
    def chunk_text(
        self, 
        text: str,
        document_id: str,
        filename: str,
        metadata: Dict[str, Any] = None
    ) -> List[Dict[str, Any]]:
        """
        Split text into overlapping chunks with metadata
        
        Args:
            text: Text to chunk
            document_id: Document UUID
            filename: Original filename
            metadata: Additional metadata to include
            
        Returns:
            List of chunk dictionaries with text and metadata
        """
        try:
            print(f"[CHUNKING] 🔪 chunk_text() called")
            print(f"[CHUNKING] 📊 Text length: {len(text)}")
            print(f"[CHUNKING] 📊 Chunk size: {self.chunk_size}, Overlap: {self.chunk_overlap}")
            
            if not text or not text.strip():
                print(f"[CHUNKING] ⚠️ Empty text provided")
                logger.warning("Empty text provided for chunking")
                return []
            
            chunks = []
            text = text.strip()
            print(f"[CHUNKING] 🔄 Starting chunking loop...")
            
            # If text is smaller than chunk_size, return single chunk
            if len(text) <= self.chunk_size:
                print(f"[CHUNKING] 📝 Text fits in single chunk ({len(text)} <= {self.chunk_size})")
                single_chunk = {
                    "text": text,
                    "metadata": {
                        "document_id": document_id,
                        "filename": filename,
                        "chunk_index": 0,
                        "start_char": 0,
                        "end_char": len(text),
                        "chunk_size": len(text)
                    }
                }
                if metadata:
                    single_chunk["metadata"].update(metadata)
                print(f"[CHUNKING] ✅ ✅ ✅ Created 1 chunk (single, no splitting needed)")
                logger.info(f"✅ Created 1 chunk from text (length: {len(text)} - fits in single chunk)")
                return [single_chunk]
            
            # Enterprise-grade chunking with proper boundaries
            start = 0
            chunk_index = 0
            text_len = len(text)
            
            while start < text_len:
                print(f"[CHUNKING] 🔄 Chunk {chunk_index} at position {start}/{text_len}")
                
                # Calculate end position
                end = min(start + self.chunk_size, text_len)
                print(f"[CHUNKING]   - Initial end: {end}")
                
                # Only look for boundaries if we're NOT at the end of text
                # AND if we have reasonable chunk size already
                if end < text_len and (end - start) >= (self.chunk_size * 0.5):
                    print(f"[CHUNKING]   - Looking for optimal boundary...")
                    
                    # Define search window for boundary (last 20% of chunk)
                    search_start = start + int(self.chunk_size * 0.8)
                    
                    # Priority 1: Paragraph break (double newline)
                    para_break = text.rfind('\n\n', search_start, end)
                    if para_break > search_start:
                        end = para_break + 2  # Include the newlines
                        print(f"[CHUNKING]   ✓ Found paragraph boundary at {end}")
                    else:
                        # Priority 2: Sentence end with space (. ! ? followed by space)
                        for punct in ['. ', '! ', '? ', '.\n', '!\n', '?\n']:
                            sentence_end = text.rfind(punct, search_start, end)
                            if sentence_end > search_start:
                                end = sentence_end + len(punct)
                                print(f"[CHUNKING]   ✓ Found sentence boundary at {end}")
                                break
                        else:
                            # Priority 3: Single newline
                            newline = text.rfind('\n', search_start, end)
                            if newline > search_start:
                                end = newline + 1
                                print(f"[CHUNKING]   ✓ Found newline boundary at {end}")
                            else:
                                # Priority 4: Word boundary (space)
                                space = text.rfind(' ', search_start, end)
                                if space > search_start:
                                    end = space + 1
                                    print(f"[CHUNKING]   ✓ Found word boundary at {end}")
                                else:
                                    print(f"[CHUNKING]   - Using hard cut at {end}")
                else:
                    print(f"[CHUNKING]   - Last chunk or full size, using end: {end}")
                
                # Extract chunk text
                chunk_text = text[start:end].strip()
                print(f"[CHUNKING]   - Extracted chunk: {len(chunk_text)} chars")
                
                # Only add non-empty chunks
                if chunk_text and len(chunk_text) >= 10:  # Minimum viable chunk size
                    chunk_metadata = {
                        "document_id": document_id,
                        "filename": filename,
                        "chunk_index": chunk_index,
                        "start_char": start,
                        "end_char": end,
                        "chunk_size": len(chunk_text)
                    }
                    
                    if metadata:
                        chunk_metadata.update(metadata)
                    
                    chunks.append({
                        "text": chunk_text,
                        "metadata": chunk_metadata
                    })
                    print(f"[CHUNKING]   ✅ Chunk {chunk_index} added (length: {len(chunk_text)})")
                    chunk_index += 1
                else:
                    print(f"[CHUNKING]   ⚠️ Skipping tiny/empty chunk")
                
                # Calculate next start with overlap
                # Only apply overlap if we're not at the end
                if end >= text_len:
                    break  # Done - reached end of text
                
                # Move start with overlap, ensuring word boundary
                new_start = end - self.chunk_overlap
                
                # Make sure overlap doesn't break words - find space boundary
                if new_start > start and new_start < text_len:
                    # Look backward from new_start within a small window to find a space
                    search_window_start = max(start, new_start - 50)  # Look back max 50 chars
                    space_pos = text.rfind(' ', search_window_start, new_start)
                    if space_pos > search_window_start:
                        new_start = space_pos + 1  # Start after the space
                        print(f"[CHUNKING]   - Next start (word-aligned): {new_start} (overlap: ~{end - new_start})")
                    else:
                        # No space found, check if we're mid-word
                        if new_start > 0 and text[new_start - 1] != ' ' and text[new_start] != ' ':
                            # We're mid-word, find next space forward
                            next_space = text.find(' ', new_start)
                            if next_space != -1 and next_space < end:
                                new_start = next_space + 1
                                print(f"[CHUNKING]   - Next start (forward-aligned): {new_start}")
                            else:
                                print(f"[CHUNKING]   - Next start (no alignment possible): {new_start}")
                        else:
                            print(f"[CHUNKING]   - Next start (at boundary): {new_start} (overlap: {self.chunk_overlap})")
                else:
                    print(f"[CHUNKING]   - Next start: {new_start}")
                
                # Safety check: ensure progress
                if new_start <= start:
                    new_start = start + 1
                    print(f"[CHUNKING]   ⚠️ Forced forward to prevent loop")
                
                start = new_start
            
            print(f"[CHUNKING] ✅ ✅ ✅ Created {len(chunks)} chunks from text")
            logger.info(f"✅ Created {len(chunks)} chunks from text (length: {len(text)})")
            return chunks
            
        except Exception as e:
            print(f"[CHUNKING] ❌ ❌ ❌ Failed to chunk text: {e}")
            logger.error(f"❌ Failed to chunk text: {e}")
            raise
    
    def chunk_by_paragraphs(
        self,
        text: str,
        document_id: str,
        filename: str,
        metadata: Dict[str, Any] = None,
        max_chunk_size: int = None
    ) -> List[Dict[str, Any]]:
        """
        Split text into chunks by paragraphs (for better semantic coherence)
        
        Args:
            text: Text to chunk
            document_id: Document UUID
            filename: Original filename
            metadata: Additional metadata
            max_chunk_size: Maximum chunk size (uses default if None)
            
        Returns:
            List of chunk dictionaries
        """
        try:
            if not text or not text.strip():
                logger.warning("Empty text provided for paragraph chunking")
                return []
            
            max_size = max_chunk_size or self.chunk_size
            chunks = []
            paragraphs = text.split('\n\n')
            
            current_chunk = ""
            chunk_index = 0
            start_pos = 0
            
            for para in paragraphs:
                para = para.strip()
                if not para:
                    continue
                
                # If adding this paragraph exceeds max size
                if current_chunk and len(current_chunk) + len(para) > max_size:
                    # Save current chunk
                    chunk_metadata = {
                        "document_id": document_id,
                        "filename": filename,
                        "chunk_index": chunk_index,
                        "start_char": start_pos,
                        "end_char": start_pos + len(current_chunk),
                        "chunk_size": len(current_chunk)
                    }
                    
                    if metadata:
                        chunk_metadata.update(metadata)
                    
                    chunks.append({
                        "text": current_chunk.strip(),
                        "metadata": chunk_metadata
                    })
                    
                    chunk_index += 1
                    start_pos += len(current_chunk)
                    current_chunk = ""
                
                # Add paragraph to current chunk
                if current_chunk:
                    current_chunk += "\n\n" + para
                else:
                    current_chunk = para
            
            # Add remaining chunk
            if current_chunk.strip():
                chunk_metadata = {
                    "document_id": document_id,
                    "filename": filename,
                    "chunk_index": chunk_index,
                    "start_char": start_pos,
                    "end_char": start_pos + len(current_chunk),
                    "chunk_size": len(current_chunk)
                }
                
                if metadata:
                    chunk_metadata.update(metadata)
                
                chunks.append({
                    "text": current_chunk.strip(),
                    "metadata": chunk_metadata
                })
            
            logger.info(f"✅ Created {len(chunks)} paragraph-based chunks")
            return chunks
            
        except Exception as e:
            logger.error(f"❌ Failed to chunk by paragraphs: {e}")
            raise


# Global instance - Optimized for performance (matching Enterprise_RAG standards)
chunking_service = ChunkingService(chunk_size=600, chunk_overlap=100)
