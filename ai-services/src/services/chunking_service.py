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
            
            # Split into chunks with overlap
            start = 0
            chunk_index = 0
            max_chunks = 100  # Hard safety limit to prevent infinite loops
            
            while start < len(text) and chunk_index < max_chunks:
                print(f"[CHUNKING] 🔄 Chunk {chunk_index} at position {start}/{len(text)}")
                # Calculate end position
                end = start + self.chunk_size
                print(f"[CHUNKING]   - End position: {end}")
                
                # If not the last chunk, try to break at sentence/word boundary
                if end < len(text):
                    print(f"[CHUNKING]   - Looking for sentence boundary...")
                    # Look for sentence end (. ! ?)
                    sentence_end = max(
                        text.rfind('. ', start, end),
                        text.rfind('! ', start, end),
                        text.rfind('? ', start, end)
                    )
                    
                    if sentence_end > start:
                        end = sentence_end + 1
                        print(f"[CHUNKING]   - Found sentence end at {end}")
                    else:
                        print(f"[CHUNKING]   - No sentence end, looking for word boundary...")
                        # Look for word boundary (space)
                        space = text.rfind(' ', start, end)
                        if space > start:
                            end = space
                            print(f"[CHUNKING]   - Found word boundary at {end}")
                
                # Extract chunk
                print(f"[CHUNKING]   - Extracting text from {start} to {end}...")
                chunk_text = text[start:end].strip()
                print(f"[CHUNKING]   - Chunk length: {len(chunk_text)}")
                
                if chunk_text:
                    # Build chunk metadata
                    chunk_metadata = {
                        "document_id": document_id,
                        "filename": filename,
                        "chunk_index": chunk_index,
                        "start_char": start,
                        "end_char": end,
                        "chunk_size": len(chunk_text)
                    }
                    
                    # Add custom metadata
                    if metadata:
                        chunk_metadata.update(metadata)
                    
                    chunks.append({
                        "text": chunk_text,
                        "metadata": chunk_metadata
                    })
                    print(f"[CHUNKING]   ✅ Chunk {chunk_index} added")
                    
                    chunk_index += 1
                
                # Move start position with overlap
                new_start = end - self.chunk_overlap
                print(f"[CHUNKING]   - Next start: {new_start} (overlap: {self.chunk_overlap})")
                
                # Ensure we make progress (prevent infinite loop)
                if new_start <= start:
                    print(f"[CHUNKING]   ⚠️ No progress made, forcing forward")
                    new_start = end
                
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
