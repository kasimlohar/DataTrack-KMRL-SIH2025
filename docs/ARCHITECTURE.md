# **DataTrack: SIH System Architecture**

### *Smart Document Automation for KMRL*

---

## 🏗️ System Architecture

### **Three-Tier Architecture Pattern**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Smart Ingestion │────│  AI Processing  │────│ Intelligent UX  │
│     Layer        │    │    Engine       │    │   & Delivery    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
    ┌─────────┐              ┌─────────┐             ┌─────────┐
    │Document │              │Knowledge│             │Analytics│
    │Database │              │   Base  │             │Dashboard│
    └─────────┘              └─────────┘             └─────────┘

```

---

## 💻 Technology Stack

### **Frontend Layer**

- **Framework:** Next.js 14 (TypeScript)
- **UI Components:** Shadcn/UI + Tailwind CSS
- **State Management:** Zustand (lightweight)
- **Real-time Updates:** Socket.io client

**Advantages of Next.js for SIH:**

- Server-side rendering → fast load
- Built-in API routes → reduced backend complexity
- Strong TypeScript support
- Instant deployment on Vercel

---

### **Backend Layer**

- **API Server:** Node.js with Express.js
- **Database:** PostgreSQL + Supabase
- **File Storage:** AWS S3 (or local demo storage)
- **Background Jobs:** BullMQ + Redis
- **Real-time Communication:** Socket.io

**Why Node.js + Express?**

- Unified language (frontend + backend = Typescript)
- Largest npm ecosystem
- Native WebSocket support
- Smooth OpenAI/API integrations
- Easy Dockerization and deployment

**Why PostgreSQL?**

- Full-text search + JSON storage
- ACID compliance
- High performance on complex queries

---

### **AI/ML Layer**

- **Document Processing:** Gemini 2.5 Flash + LangChain
- **OCR Engine:** Google Cloud Vision (best Malayalam support)
- **Vector Database:** ChromaDB
- **Classification:** Gemini 2.5 Flash

**AI Pipeline Example:**

```jsx
const aiPipeline = {
  ocr: 'Google Cloud Vision OCR',
  classification: 'Gemini 2.5 Flash',
  extraction: 'Gemini 2.5 Flash',
  summarization: 'Gemini 2.5 Flash'
};

```

---

### **Infrastructure (Demo-Ready)**

- **Containerization:** Docker + Docker Compose
- **Deployment:** Vercel (frontend) + Azure (backend)
- **Monitoring:** Simple metrics dashboard
- **Security:** JWT auth + Role-Based Access Control (RBAC)

---

### **Final Tech Stack Summary**

```json
{
  "frontend": "Next.js 14 + TypeScript + Tailwind",
  "backend": "Node.js + Express + TypeScript",
  "database": "PostgreSQL + Supabase",
  "ai": "Gemini 2.5 Flash + Google Vision",
  "storage": "AWS S3",
  "deployment": "Vercel + Azure",
  "realtime": "Socket.io",
  "advantages": [
    "Single language across stack",
    "Fastest development time",
    "Excellent demo capabilities",
    "Strong ecosystem"
  ]
}

```

---

## 🔧 Core Components Deep Dive

### **1. Smart Document Ingestion**

- Drag-and-drop multi-file upload
- Email + WhatsApp Business API connectors
- Auto file-type detection & validation
- Duplicate prevention (file hashing)

```jsx
const documentSources = {
  email: new EmailConnector(),
  sharepoint: new SharePointConnector(),
  whatsapp: new WhatsAppConnector(),
  upload: new DirectUploadHandler(),
  scanner: new NetworkScannerConnector()
};

```

---

### **2. AI-Powered Processing Engine**

- 99%+ OCR accuracy (English + Malayalam)
- Auto-classification (20+ document types)
- Smart entity extraction (dates, amounts, compliance keywords)
- Automatic summarization with action items

```python
class DocumentProcessor:
    async def process_document(self, file_path):
        text = await GoogleVisionOCR().extract_text(file_path)
        doc_type = await Gemini2.5FlashClassifier().classify(text)
        entities = await SmartDataExtractor().extract_entities(text, doc_type)
        return ProcessedDocument(text, doc_type, entities)

```

---

### **3. Intelligent Routing & Notifications**

- Priority-based routing (1–10 urgency scale)
- Auto stakeholder identification
- Multi-channel notifications (Email, SMS, Dashboard)
- Escalation for overdue items

```jsx
class SmartRouter {
  async routeDocument(document) {
    const priority = await this.calculatePriority(document);
    const stakeholders = await this.identifyStakeholders(document);
    if (priority === 'CRITICAL') await this.sendImmediateAlerts(stakeholders);
    return this.createRoutingPlan(document, stakeholders, priority);
  }
}

```

---

## 📊 User Experience

### **1. Executive Dashboard**

- Real-time metrics (processed docs, compliance score)
- Alert center for critical items
- Trend analysis (response times, cost savings)

### **2. Document Upload Interface**

- Multi-source ingestion (email, WhatsApp, drag-drop)
- Live OCR + classification progress
- Instant preview + correction

### **3. Smart Search & Discovery**

- Natural language semantic search
- Advanced filters (date, type, priority, dept.)
- AI-based related document recommendations

### **4. Mobile-First Design**

- Document capture & upload
- Offline sync capability
- QR scanning + voice notes

---

## 🚀 Demonstration Strategy

**5-Minute Live Demo Flow**

1. Upload mixed-language documents → show OCR + classification
2. Query “safety incidents last month” → show summary + routing
3. Executive dashboard → show compliance score + cost savings

**Sample Data Strategy**

- Realistic KMRL docs: safety reports, invoices, schedules
- English + Malayalam
- PDFs, images, emails, WhatsApp exports
- 6 months of historical data

---

## 🎯 Key Differentiators

1. **Bilingual Intelligence:** Strong Malayalam NLP support
2. **KMRL Domain-Specific:** Pre-trained transportation context
3. **Real-time AI:** Sub-30s classification
4. **Compliance Tracking:** Built-in regulation monitoring
5. **Stakeholder Summaries:** Personalized alerts & reports
6. **Mobile Ready:** Optimized for field workers

---

## ⚠️ Risk Mitigation

**Technical Risks**

- API rate limits → caching & fallback models
- OCR accuracy → human-in-loop for critical docs
- Performance → horizontal scaling + load balancing

**Business Risks**

- Change management → phased rollout + training
- Data privacy → encryption + RBAC from day one
- Integration complexity → start with pilot departments

---

## ✅ SIH Success Factors Met

- ✅ Clear problem-solution mapping (KMRL pain points)
- ✅ Proven technical feasibility
- ✅ Innovative bilingual AI-first approach
- ✅ Quantified impact (ROI, compliance gains)
- ✅ Scalable architecture roadmap
- ✅ Demo-ready prototype in 48 hours

---