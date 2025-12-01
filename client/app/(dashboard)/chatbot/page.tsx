"use client";

import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, User, Loader2, FileText, Paperclip, X, Sparkles, Search, Plus, PenTool, Image, Code, Lightbulb } from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  attachments?: { name: string; size: string }[];
}

interface Conversation {
  id: string;
  title: string;
  preview: string;
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([
    { id: "1", title: "Document Analysis Query", preview: "Analyzing engineering docs..." },
    { id: "2", title: "Financial Reports Search", preview: "Searching Q4 reports..." },
    { id: "3", title: "Compliance Check", preview: "Checking regulatory docs..." },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [showWelcome, setShowWelcome] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachedFiles(Array.from(e.target.files));
    }
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSend = async () => {
    if ((!input.trim() && attachedFiles.length === 0) || isLoading) return;

    setShowWelcome(false);

    const attachments = attachedFiles.map((file) => ({
      name: file.name,
      size: (file.size / 1024).toFixed(1) + " KB",
    }));

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim() || "Uploaded documents",
      timestamp: new Date(),
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setAttachedFiles([]);
    setIsLoading(true);

    // Simulate AI response
    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: attachments.length > 0
          ? `I've received ${attachments.length} file(s). I can analyze these documents and help you extract insights, search for specific information, or answer questions about their content. What would you like to know?`
          : `I understand you're asking about: "${userMessage.content}". This is a demo response. In production, this would connect to your AI services to provide intelligent document analysis, search capabilities, and data insights.`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setIsLoading(false);
    }, 1500);
  };

  const handleQuickAction = (action: string) => {
    setInput(action);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-full">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">

        {/* Messages Area */}
        <div className="flex-1 min-h-0 overflow-y-auto px-8 py-6 pb-8">
          {showWelcome ? (
            <div className="max-w-3xl mx-auto">
              {/* Welcome Header */}
              <div className="text-center mb-12 mt-12">
                <h1 className="text-5xl font-bold mb-4">Welcome to DataTrack</h1>
                <p className="text-muted-foreground text-lg">
                  Get started by selecting a task and AI Chat can do the rest. Not sure where to start?
                </p>
              </div>

              {/* Action Cards */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <button
                  onClick={() => handleQuickAction("Analyze and summarize documents")}
                  className="p-6 rounded-2xl text-left hover:shadow-lg transition-all border-2"
                  style={{ 
                    borderColor: 'rgba(109, 40, 217, 0.15)',
                    background: 'rgba(109, 40, 217, 0.02)'
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{
                      background: 'rgba(251, 191, 36, 0.2)'
                    }}>
                      <PenTool className="w-5 h-5" style={{ color: '#f59e0b' }} />
                    </div>
                    <Plus className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="font-semibold mb-1">Analyze documents</div>
                </button>

                <button
                  onClick={() => handleQuickAction("Generate insights from data")}
                  className="p-6 rounded-2xl text-left hover:shadow-lg transition-all border-2"
                  style={{ 
                    borderColor: 'rgba(109, 40, 217, 0.15)',
                    background: 'rgba(109, 40, 217, 0.02)'
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{
                      background: 'rgba(96, 165, 250, 0.2)'
                    }}>
                      <Lightbulb className="w-5 h-5" style={{ color: '#3b82f6' }} />
                    </div>
                    <Plus className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="font-semibold mb-1">Generate insights</div>
                </button>

                <button
                  onClick={() => handleQuickAction("Search through documents")}
                  className="p-6 rounded-2xl text-left hover:shadow-lg transition-all border-2"
                  style={{ 
                    borderColor: 'rgba(109, 40, 217, 0.15)',
                    background: 'rgba(109, 40, 217, 0.02)'
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{
                      background: 'rgba(134, 239, 172, 0.3)'
                    }}>
                      <Search className="w-5 h-5" style={{ color: '#22c55e' }} />
                    </div>
                    <Plus className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="font-semibold mb-1">Search documents</div>
                </button>

                <button
                  onClick={() => handleQuickAction("Extract data from files")}
                  className="p-6 rounded-2xl text-left hover:shadow-lg transition-all border-2"
                  style={{ 
                    borderColor: 'rgba(109, 40, 217, 0.15)',
                    background: 'rgba(109, 40, 217, 0.02)'
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{
                      background: 'rgba(244, 114, 182, 0.2)'
                    }}>
                      <Code className="w-5 h-5" style={{ color: '#ec4899' }} />
                    </div>
                    <Plus className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="font-semibold mb-1">Extract data</div>
                </button>
              </div>
            </div>
          ) : (

            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
                >
                  {/* Avatar */}
                  <div className="flex-shrink-0">
                  {message.role === "assistant" ? (
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{
                      background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
                    }}>
                      <img src="/logos/logo.svg" alt="DataTrack" className="w-5 h-5" />
                    </div>
                  ) : (
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{
                        background: 'rgba(109, 40, 217, 0.1)',
                        border: '1px solid rgba(109, 40, 217, 0.2)',
                      }}>
                        <User className="w-4 h-4" style={{ color: '#6D28D9' }} />
                      </div>
                    )}
                  </div>

                  {/* Message Content */}
                  <div className="flex-1 max-w-[85%]">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium">
                        {message.role === "assistant" ? "DataTrack AI" : "You"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {message.timestamp.toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    
                    {message.attachments && message.attachments.length > 0 && (
                      <div className="mb-2 space-y-1">
                        {message.attachments.map((file, idx) => (
                          <div
                            key={idx}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs mr-2"
                            style={{
                              background: 'rgba(109, 40, 217, 0.1)',
                              border: '1px solid rgba(109, 40, 217, 0.2)',
                            }}
                          >
                            <FileText className="w-3 h-3" />
                            <span>{file.name}</span>
                            <span className="text-muted-foreground">({file.size})</span>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className={`text-sm leading-relaxed ${message.role === "assistant" ? "text-foreground" : ""}`}>
                      {message.content}
                    </div>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex gap-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{
                      background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
                    }}>
                      <img src="/logos/logo.svg" alt="DataTrack" className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-medium mb-1">DataTrack AI</div>
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#6D28D9' }} />
                      <span className="text-sm text-muted-foreground">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area - Fixed at bottom */}
        <div className="flex-shrink-0 border-t px-8 py-4 bg-background" style={{ borderColor: 'rgba(109, 40, 217, 0.1)' }}>
          <div className="max-w-3xl mx-auto">
            {/* Attached Files Preview */}
            {attachedFiles.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {attachedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm"
                    style={{
                      background: 'rgba(109, 40, 217, 0.1)',
                      border: '1px solid rgba(109, 40, 217, 0.2)',
                    }}
                  >
                    <FileText className="w-4 h-4" style={{ color: '#6D28D9' }} />
                    <span className="max-w-[150px] truncate">{file.name}</span>
                    <span className="text-xs text-muted-foreground">
                      ({(file.size / 1024).toFixed(1)} KB)
                    </span>
                    <button
                      onClick={() => removeFile(index)}
                      className="ml-1 hover:bg-red-500/20 rounded p-0.5 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input Row */}
            <div className="flex items-center gap-3 p-4 rounded-2xl" style={{
              background: 'hsl(var(--background))',
              border: '2px solid rgba(109, 40, 217, 0.2)',
            }}>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                accept=".pdf,.doc,.docx,.txt,.csv,.xlsx"
              />
              
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                variant="ghost"
                size="sm"
                className="h-9 px-3 hover:bg-violet-500/10 rounded-lg"
              >
                <Paperclip className="w-5 h-5" style={{ color: '#6D28D9' }} />
                <span className="ml-2 text-sm">Attach</span>
              </Button>

              <div className="h-6 w-px bg-border" />

              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask DataTrack AI anything..."
                disabled={isLoading}
                className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-9"
              />

              <Button
                onClick={handleSend}
                disabled={(!input.trim() && attachedFiles.length === 0) || isLoading}
                size="sm"
                className="h-9 px-4 rounded-lg"
                style={{
                  background: (input.trim() || attachedFiles.length > 0) && !isLoading
                    ? 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)'
                    : 'rgba(109, 40, 217, 0.3)',
                }}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>

            <p className="text-xs text-center text-muted-foreground mt-3">
              DataTrack AI may generate inaccurate information. Model: DataTrack AI v1.3
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
