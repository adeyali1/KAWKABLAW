## 1. Architecture Design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[Express.js Backend API]
    C --> D[Supabase Database (pgvector)]
    C --> E[DeepSeek API]
    C --> F[Redis Cache]
    C --> G[File Storage Service]
    
    subgraph "Frontend Layer"
        B
    end
    
    subgraph "Backend Layer"
        C
        F
    end
    
    subgraph "Data Layer"
        D
        G
    end
    
    subgraph "External Services"
        E
    end
```

## 2. Technology Description
- **Frontend**: React@18 + TypeScript + TailwindCSS@3 + Vite
- **Initialization Tool**: vite-init
- **Backend**: Express.js@4 + TypeScript + Supabase SDK
- **Database**: Supabase (PostgreSQL) with pgvector extension
- **Vector Store**: Supabase pgvector for document embeddings
- **Cache**: Redis for session management and response caching
- **AI/ML**: DeepSeek API (LLM) + RAG Pipeline for legal document analysis
- **File Storage**: Supabase Storage for document management

## 3. Route Definitions
| Route | Purpose |
|-------|---------|
| / | Landing page with product information |
| /login | User authentication page |
| /register | User registration with role selection |
| /dashboard | Main dashboard based on user role |
| /consultation/new | Create new consultation request |
| /consultation/:id | View specific consultation and response |
| /documents | Document management interface |
| /admin | Admin panel for system management |
| /admin/documents | Document upload and training interface |
| /admin/users | User management interface |

## 4. API Definitions

### 4.1 Authentication APIs
```
POST /api/auth/login
```
Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| email | string | true | User email address |
| password | string | true | User password |
| role | string | true | User role (admin/professional/client) |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| token | string | JWT authentication token |
| user | object | User profile information |
| role | string | User role permissions |

### 4.2 Consultation APIs
```
POST /api/consultations
```
Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| title | string | true | Consultation title |
| description | string | true | Detailed case description |
| category | string | true | Legal category (corporate/litigation/etc) |
| urgency | string | true | Urgency level (low/medium/high) |
| documents | array | false | Array of document IDs |

```
GET /api/consultations/:id
```
Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| id | string | Consultation unique ID |
| question | object | Original consultation request |
| response | object | AI-generated response with citations |
| confidence_score | number | Accuracy confidence (0-100) |
| status | string | Processing status |

### 4.3 Document Management APIs
```
POST /api/documents/upload
```
Request (multipart/form-data):
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| file | file | true | PDF/DOCX/TXT file |
| category | string | true | Document category |
| description | string | false | Document description |

```
POST /api/documents/train
```
Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| document_ids | array | true | Array of document IDs to train |
| model_version | string | true | Target model version |

## 5. Server Architecture Diagram
```mermaid
graph TD
    A[Client / Frontend] --> B[Authentication Middleware]
    B --> C[Route Controllers]
    C --> D[Business Logic Layer]
    D --> E[Data Access Layer]
    E --> F[(Supabase Database)]
    D --> G[AI Service Layer]
    G --> H[DeepSeek API]
    G --> K[RAG Engine]
    K --> F
    D --> I[File Service Layer]
    I --> J[Supabase Storage]
    
    subgraph "API Server"
        B
        C
        D
        E
        G
        K
        I
    end
```

## 6. Data Model

### 6.1 Entity Relationship Diagram
```mermaid
erDiagram
    USER ||--o{ CONSULTATION : submits
    USER {
        uuid id PK
        string email UK
        string password_hash
        string name
        string role
        string license_number
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    
    CONSULTATION ||--o{ RESPONSE : has
    CONSULTATION ||--o{ CONSULTATION_DOCUMENT : contains
    CONSULTATION {
        uuid id PK
        uuid user_id FK
        string title
        text description
        string category
        string urgency
        string status
        timestamp created_at
        timestamp updated_at
    }
    
    RESPONSE ||--o{ CITATION : includes
    RESPONSE {
        uuid id PK
        uuid consultation_id FK
        text content
        decimal confidence_score
        string model_version
        timestamp created_at
    }
    
    DOCUMENT ||--o{ CONSULTATION_DOCUMENT : referenced_by
    DOCUMENT ||--o{ DOCUMENT_VERSION : has_versions
    DOCUMENT ||--o{ DOCUMENT_EMBEDDING : has_vectors
    DOCUMENT {
        uuid id PK
        string file_name
        string file_type
        string category
        text description
        uuid uploaded_by FK
        timestamp uploaded_at
    }
    
    DOCUMENT_EMBEDDING {
        uuid id PK
        uuid document_id FK
        vector embedding
        text chunk_content
        json metadata
    }
    
    CITATION {
        uuid id PK
        uuid response_id FK
        uuid document_id FK
        string section_reference
        text excerpt
        integer relevance_score
    }
    
    AUDIT_LOG {
        uuid id PK
        uuid user_id FK
        string action
        json metadata
        string ip_address
        timestamp created_at
    }
```

### 6.2 Data Definition Language

**Users Table**
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'professional', 'client')),
    license_number VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can manage all users" ON users FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
```

**Consultations Table**
```sql
CREATE TABLE consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    urgency VARCHAR(20) NOT NULL CHECK (urgency IN ('low', 'medium', 'high')),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_consultations_user_id ON consultations(user_id);
CREATE INDEX idx_consultations_status ON consultations(status);
CREATE INDEX idx_consultations_created_at ON consultations(created_at DESC);

-- Row Level Security
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own consultations" ON consultations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all consultations" ON consultations FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
```

**Responses Table**
```sql
CREATE TABLE responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consultation_id UUID NOT NULL REFERENCES consultations(id),
    content TEXT NOT NULL,
    confidence_score DECIMAL(5,2) NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 100),
    model_version VARCHAR(50) NOT NULL,
    processing_time_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_responses_consultation_id ON responses(consultation_id);
CREATE INDEX idx_responses_model_version ON responses(model_version);

-- Row Level Security
ALTER TABLE responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view responses for own consultations" ON responses FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM consultations 
        WHERE consultations.id = consultation_id 
        AND consultations.user_id = auth.uid()
    )
);
```

**Documents Table**
```sql
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    uploaded_by UUID NOT NULL REFERENCES users(id),
    is_active BOOLEAN DEFAULT true,
    metadata JSONB,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_documents_category ON documents(category);
CREATE INDEX idx_documents_uploaded_by ON documents(uploaded_by);
CREATE INDEX idx_documents_uploaded_at ON documents(uploaded_at DESC);

-- Row Level Security
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage documents" ON documents FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
CREATE POLICY "Users can view active documents" ON documents FOR SELECT USING (is_active = true);
```

**Document Embeddings Table**
```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE document_embeddings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    embedding vector(1536), -- Dimension depends on the embedding model used
    chunk_content TEXT NOT NULL,
    chunk_index INTEGER,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_document_embeddings_document_id ON document_embeddings(document_id);
-- HNSW index for fast similarity search
CREATE INDEX idx_document_embeddings_embedding ON document_embeddings USING hnsw (embedding vector_cosine_ops);

-- Row Level Security
ALTER TABLE document_embeddings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage embeddings" ON document_embeddings FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
CREATE POLICY "System can read embeddings" ON document_embeddings FOR SELECT USING (true); -- Adjust based on service role usage
```

**Audit Logs Table**
```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID,
    metadata JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Row Level Security
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view all audit logs" ON audit_logs FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
CREATE POLICY "Users can view own audit logs" ON audit_logs FOR SELECT USING (auth.uid() = user_id);
```

## 7. Security Implementation

### 7.1 Authentication & Authorization
- JWT-based authentication with refresh tokens
- Role-based access control (RBAC) with middleware validation
- Multi-factor authentication for admin accounts
- Session management with Redis caching
- Password requirements: minimum 12 characters, complexity rules

### 7.2 Data Protection
- End-to-end encryption for sensitive data transmission
- Database encryption at rest using Supabase built-in encryption
- Document storage with encrypted file paths and access tokens
- PII data masking in logs and non-production environments
- Regular security audits and penetration testing

### 7.3 Compliance Features
- Comprehensive audit logging for all user actions
- Data retention policies with automated cleanup
- GDPR compliance with data export and deletion capabilities
- Attorney-client privilege protection mechanisms
- Secure backup and disaster recovery procedures