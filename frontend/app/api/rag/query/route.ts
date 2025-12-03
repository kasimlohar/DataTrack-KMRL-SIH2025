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
    if (!body.query || typeof body.query !== 'string') {
      return NextResponse.json({ 
        success: false, 
        error: 'Query is required and must be a string' 
      }, { status: 400 });
    }

    // Forward the request to the backend
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
    const response = await fetch(`${backendUrl}/api/rag/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify({
        query: body.query,
        document_ids: body.document_ids || null,
        max_results: body.max_results || 5,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Backend RAG query failed:', errorData);
      return NextResponse.json({ 
        success: false, 
        error: `Backend error: ${response.status}` 
      }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);

  } catch (error) {
    console.error('RAG query API error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}