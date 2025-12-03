"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Send, FileText, MessageCircle, Settings, Download, Trash2, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth-context';
import { AuthService } from '@/lib/auth';

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  contextChunks?: ContextChunk[];
  metadata?: any;
}

interface ContextChunk {
  document_id: string;
  chunk_text: string;
  similarity: number;
  metadata: any;
}

interface RAGServiceStatus {
  rag_service: string;
  database: string;
  embeddings_service: string;
  gemini_client: string;
  timestamp: string;
}

const RAGChatPage = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [serviceStatus, setServiceStatus] = useState<RAGServiceStatus | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  
  // Settings
  const [maxResults, setMaxResults] = useState([5]);
  const [documentFilter, setDocumentFilter] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    checkServiceHealth();
    // Check health every 30 seconds
    const interval = setInterval(checkServiceHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkServiceHealth = async () => {
    try {
      const response = await fetch('/api/rag/health');
      const data = await response.json();
      
      if (data.success && data.status) {
        setServiceStatus(data.status);
      }
    } catch (error) {
      console.error('Health check failed:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    // Check authentication
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to use the RAG chat.",
        variant: "destructive",
      });
      return;
    }

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      // Get authentication token
      const token = await AuthService.getToken();
      if (!token) {
        throw new Error('Failed to get authentication token');
      }

      const requestBody = {
        query: inputMessage,
        max_results: maxResults[0],
        document_ids: documentFilter ? [documentFilter] : undefined,
      };

      const response = await fetch('/api/rag/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('RAG query failed:', errorData);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      // Check if response has expected structure
      if (!data.success && data.error) {
        throw new Error(data.error);
      }

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: data.answer || 'I apologize, but I could not generate a response.',
        timestamp: new Date(),
        contextChunks: data.context_chunks || [],
        metadata: data.metadata,
      };

      setMessages(prev => [...prev, assistantMessage]);

    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });

      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: 'I apologize, but I encountered an error while processing your request. Please try again.',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    toast({
      title: "Chat cleared",
      description: "All messages have been removed.",
    });
  };

  const exportChat = () => {
    const chatData = {
      messages,
      timestamp: new Date().toISOString(),
      settings: {
        maxResults: maxResults[0],
        documentFilter,
      },
    };

    const dataStr = JSON.stringify(chatData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `rag-chat-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const getStatusIcon = (status: string) => {
    if (status.includes('healthy')) {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    } else if (status.includes('error')) {
      return <XCircle className="h-4 w-4 text-red-500" />;
    } else {
      return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="container mx-auto px-6 py-8 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <MessageCircle className="h-8 w-8 text-blue-600" />
            RAG Document Chat
            {user && (
              <Badge variant="secondary" className="ml-2">
                {user.email}
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground mt-2">
            Ask questions about your documents. The AI will search through the content and provide relevant answers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowSettings(!showSettings)}>
            <Settings className="h-4 w-4 mr-1" />
            Settings
          </Button>
          <Button variant="outline" size="sm" onClick={exportChat}>
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>
          <Button variant="outline" size="sm" onClick={clearChat}>
            <Trash2 className="h-4 w-4 mr-1" />
            Clear
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* RAG Service Status */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">🔧 RAG Service Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {serviceStatus ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Embeddings Service</span>
                    {getStatusIcon(serviceStatus.embeddings_service)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Vector Store</span>
                    {getStatusIcon(serviceStatus.database)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Gemini Client</span>
                    {getStatusIcon(serviceStatus.gemini_client)}
                  </div>
                </>
              ) : (
                <div className="text-sm text-muted-foreground">Loading status...</div>
              )}
            </CardContent>
          </Card>

          {/* Settings Panel */}
          {showSettings && (
            <Card className="mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Query Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Max Results</Label>
                  <div className="mt-2">
                    <Slider
                      value={maxResults}
                      onValueChange={setMaxResults}
                      max={10}
                      min={1}
                      step={1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>1</span>
                      <span>{maxResults[0]}</span>
                      <span>10</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Number of document chunks to retrieve
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Filter Documents</Label>
                  <Input
                    placeholder="Leave empty to search all documents"
                    value={documentFilter}
                    onChange={(e) => setDocumentFilter(e.target.value)}
                    className="mt-2"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Leave empty to search all documents
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <Card className="mt-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">🚀 Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs"
                onClick={() => setInputMessage("What are the key findings in the latest reports?")}
              >
                <FileText className="h-3 w-3 mr-2" />
                Key Findings
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs"
                onClick={() => setInputMessage("Summarize the main action items from recent documents")}
              >
                <FileText className="h-3 w-3 mr-2" />
                Action Items
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs"
                onClick={() => setInputMessage("Show me budget information")}
              >
                <FileText className="h-3 w-3 mr-2" />
                Budget Info
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Chat Interface */}
        <div className="lg:col-span-3">
          <Card className="h-[600px] flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                💬 Document Chat
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Ask questions about your documents. The AI will search through the content and provide relevant answers.
              </p>
            </CardHeader>
            
            <CardContent className="flex-1 flex flex-col p-0">
              {/* Messages Area */}
              <ScrollArea className="flex-1 p-4">
                {messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-center">
                    <div>
                      <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-muted-foreground mb-2">
                        Start a conversation
                      </h3>
                      <p className="text-sm text-muted-foreground max-w-sm">
                        Ask questions about your documents. I'll search through the content and provide relevant answers based on what I find.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[80%] space-y-2`}>
                          <div
                            className={`rounded-lg px-4 py-3 ${
                              message.type === 'user'
                                ? 'bg-blue-600 text-white'
                                : 'bg-muted'
                            }`}
                          >
                            <p className="text-sm">{message.content}</p>
                          </div>
                          
                          {/* Context chunks for assistant messages */}
                          {message.type === 'assistant' && message.contextChunks && message.contextChunks.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-xs text-muted-foreground font-medium">
                                Sources found ({message.contextChunks.length}):
                              </p>
                              {message.contextChunks.map((chunk, idx) => (
                                <div key={idx} className="bg-background border rounded p-3">
                                  <div className="flex items-center justify-between mb-2">
                                    <Badge variant="secondary" className="text-xs">
                                      {chunk.document_id.substring(0, 8)}...
                                    </Badge>
                                    <Badge variant="outline" className="text-xs">
                                      {(chunk.similarity * 100).toFixed(1)}% match
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground">
                                    {chunk.chunk_text.length > 200 
                                      ? chunk.chunk_text.substring(0, 200) + "..."
                                      : chunk.chunk_text}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                          
                          <p className="text-xs text-muted-foreground">
                            {formatTime(message.timestamp)}
                          </p>
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="bg-muted rounded-lg px-4 py-3 max-w-[80%]">
                          <div className="flex items-center space-x-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                            <p className="text-sm">Searching documents and generating response...</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </ScrollArea>

              <Separator />

              {/* Input Area */}
              <div className="p-4">
                <div className="flex space-x-2">
                  <Input
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Ask a question about your documents..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    disabled={isLoading}
                    className="flex-1"
                  />
                  <Button 
                    onClick={sendMessage} 
                    disabled={isLoading || !inputMessage.trim()}
                    size="sm"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Press Enter to send, Shift+Enter for new line
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default RAGChatPage;