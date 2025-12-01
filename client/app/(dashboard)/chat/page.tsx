"use client";

import RagChat from "./RagChat";

const ChatPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">AI Document Assistant</h1>
          <p className="text-muted-foreground">
            Chat with your documents using AI-powered semantic search and retrieval
          </p>
        </div>
      </div>

      {/* Full-height RAG Chat Component */}
      <div className="h-[calc(100vh-12rem)]">
        <RagChat />
      </div>
    </div>
  );
};

export default ChatPage;
