import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Get authorization header from the request
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json({ 
        success: false, 
        error: 'Unauthorized - No token provided' 
      }, { status: 401 });
    }

    // Get the request body
    const body = await request.json();
    
    // Validate required fields
    if (!body.document_id || typeof body.document_id !== 'string') {
      return NextResponse.json({ 
        success: false, 
        error: 'Document ID is required' 
      }, { status: 400 });
    }

    // Forward the request to the backend
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
    const response = await fetch(`${backendUrl}/api/rag/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify({
        document_id: body.document_id,
        force_reprocess: body.force_reprocess || false,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Backend RAG process failed:', errorData);
      return NextResponse.json({ 
        success: false, 
        error: `Backend error: ${response.status}` 
      }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);

  } catch (error) {
    console.error('RAG process API error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}