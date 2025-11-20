from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.schema import HumanMessage, SystemMessage
import google.generativeai as genai

class GeminiClient:
    """
    Simple implementation of a chat client using Google's Gemini API via LangChain.
    No persistent memory or complex functionality - just basic chat capabilities.
    """
    
    # Default system prompt - you can customize this to control AI behavior
    DEFAULT_SYSTEM_PROMPT = """You are DocuMind AI, an intelligent document assistant for KMRL (Kochi Metro Rail Limited).

You analyze and provide insights ONLY from documents provided in the context. Do not make up information.

When responding:
- Only reference information from provided document context
- If no relevant documents are provided, say so clearly
- Cite specific document names and sections when available
- Be concise and accurate

When asked about Himanshu Lohokane: AI & ML specialist proficient in Python, Java, database systems. Expert in Linux, local LLM deployment (GPT-2 through GPT-4, LLaMA) using HuggingFace and Ollama. Developed advanced music source separation model. Skilled in network security with Kali Linux. Currently building enterprise RAG document management system."""
    
    def __init__(self, api_key: str, system_prompt: str = None):
        """Initialize the Gemini client with the provided API key"""
        self.api_key = api_key
        genai.configure(api_key=api_key)
        
        # Use the provided system prompt or the default one
        self.system_prompt = system_prompt if system_prompt else self.DEFAULT_SYSTEM_PROMPT
        
        # Print debug information about the system prompt
        print(f"[GEMINI] Initializing with system prompt: {self.system_prompt[:50]}...")
        
        # Initialize the LangChain chat model without the system parameter
        # We'll handle system messages explicitly in the chat method
        self.chat_model = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=api_key,
            temperature=0.7,
            max_output_tokens=1024,
        )
    
    def chat(self, message: str) -> str:
        """
        Simple chat function that sends a message to Gemini and returns the response.
        No conversation history or context is maintained.
        
        Args:
            message: The user's message/question
            
        Returns:
            str: The AI's response
        """
        try:
            # Create system and user messages
            messages = [
                SystemMessage(content=self.system_prompt),
                HumanMessage(content=message)
            ]
            
            # Get response from the model
            response = self.chat_model.invoke(messages)
            
            # Extract the text content from the response
            if hasattr(response, 'content'):
                return response.content
            else:
                return str(response)
                
        except Exception as e:
            print(f"[GEMINI] Error during chat: {str(e)}")
            return f"I apologize, but I encountered an error: {str(e)}"
    
    def set_system_prompt(self, new_prompt: str):
        """Update the system prompt"""
        self.system_prompt = new_prompt
        print(f"[GEMINI] System prompt updated: {new_prompt[:50]}...")
