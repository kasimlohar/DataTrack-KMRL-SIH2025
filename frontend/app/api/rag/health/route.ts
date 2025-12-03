import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // RAG health check doesn't need authentication since it's just status
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
    const response = await fetch(`${backendUrl}/api/rag/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return NextResponse.json({ 
        success: false, 
        healthy: false,
        error: `Backend error: ${response.status}` 
      }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);

  } catch (error) {
    console.error('RAG health check API error:', error);
    return NextResponse.json({ 
      success: false, 
      healthy: false,
      error: 'Internal server error' 
    }, { status: 500 });
  }
}