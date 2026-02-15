# Kawkab AI Law Bot - Technical Architecture Document

## 1. Architecture Design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[Supabase SDK]
    C --> D[Supabase Auth Service]
    C --> E[Supabase Database]
    C --> F[Supabase Storage]
    B --> G[AI Law API Service]
    
    subgraph "Frontend Layer"
        B
        H[React Router]
        I[State Management]
        J[UI Components]
    end
    
    subgraph "Backend Services"
        G
        K[AI Processing Engine]
        L[Document Parser]
    end
    
    subgraph "Supabase Services"
        D
        E
        F
    end
    
    subgraph "External APIs"
        M[Legal Database API]
        N[Document Processing API]
    end
```

## 2. Technology Description

### Frontend Stack
- **Framework**: React@18 with TypeScript for type safety
- **Styling**: Tailwind CSS@3 for utility-first styling
- **Build Tool**: Vite for fast development and optimized builds
- **State Management**: React Context API with useReducer for complex state
- **Routing**: React Router@6 for client-side routing
- **UI Components**: Headless UI for accessible, customizable components
- **Icons**: Lucide React for consistent iconography
- **Forms**: React Hook Form with Zod validation
- **HTTP Client**: Axios for API communication
- **Animation**: Framer Motion for smooth animations

### Backend Services
- **Primary Backend**: Supabase (BaaS)
- **Authentication**: Supabase Auth with JWT tokens
- **Database**: PostgreSQL via Supabase
- **File Storage**: Supabase Storage for document uploads
- **AI Integration**: Custom AI service for legal processing
- **Real-time**: Supabase Realtime for live chat features

### Development Tools
- **Initialization Tool**: vite-init
- **Package Manager**: npm
- **Linting**: ESLint with Airbnb configuration
- **Formatting**: Prettier
- **Testing**: Jest + React Testing Library

## 3. Route Definitions

| Route | Purpose | Authentication |
|-------|---------|------------------|
| `/` | Homepage with hero section and feature showcase | Public |
| `/chat` | Main AI chat interface | Required |
| `/login` | User authentication page | Public |
| `/register` | User registration with email verification | Public |
| `/dashboard` | User dashboard with analytics | Required |
| `/documents` | Document library and templates | Required |
| `/profile` | User profile and settings | Required |
| `/subscription` | Subscription management and billing | Required |
| `/admin` | Admin panel for user management | Admin only |
| `/legal-templates` | Browse and download legal templates | Required |
| `/consultation-history` | View past AI consultations | Required |

## 4. API Definitions

### 4.1 Authentication APIs

**User Registration**
```
POST /api/auth/register
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|-------------|-------------|
| email | string | true | User email address |
| password | string | true | Minimum 8 characters |
| name | string | true | Full name |
| phone | string | false | Contact number |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| user | object | User data with ID |
| session | object | JWT token and refresh token |
| message | string | Success confirmation |

**User Login**
```
POST /api/auth/login
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|-------------|-------------|
| email | string | true | Registered email |
| password | string | true | User password |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| user | object | User profile data |
| access_token | string | JWT access token |
| refresh_token | string | Refresh token for renewal |

### 4.2 AI Chat APIs

**Send Legal Query**
```
POST /api/chat/query
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|-------------|-------------|
| message | string | true | Legal question or query |
| context | string | false | Previous conversation context |
| document_id | string | false | Related document ID |
| category | string | false | Legal category (family, business, etc.) |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| response | string | AI-generated legal advice |
| confidence | number | Accuracy score (0-1) |
| sources | array | Legal references and citations |
| suggested_actions | array | Recommended next steps |

**Upload Document**
```
POST /api/documents/upload
```

Request (Form Data):
| Param Name | Param Type | isRequired | Description |
|------------|------------|-------------|-------------|
| file | file | true | PDF/DOCX document |
| type | string | true | Document category |
| description | string | false | Optional description |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| document_id | string | Unique document identifier |
| url | string | Secure download URL |
| metadata | object | File size, type, upload date |

## 5. Server Architecture Diagram

```mermaid
graph TD
    A[Client Request] --> B[API Gateway]
    B --> C[Authentication Layer]
    C --> D[Rate Limiter]
    D --> E[Business Logic Layer]
    E --> F[AI Service Integration]
    E --> G[Database Layer]
    F --> H[External Legal APIs]
    G --> I[Supabase PostgreSQL]
    
    subgraph "Request Processing"
        B
        C
        D
    end
    
    subgraph "Application Logic"
        E
        F
    end
    
    subgraph "Data Layer"
        G
        I
    end
    
    subgraph "External Services"
        H
    end
```

## 6. Data Model

### 6.1 Data Model Definition

```mermaid
erDiagram
    USERS ||--o{ CONSULTATIONS : creates
    USERS ||--o{ DOCUMENTS : uploads
    USERS ||--o{ SUBSCRIPTIONS : has
    CONSULTATIONS ||--o{ MESSAGES : contains
    DOCUMENTS ||--o{ CONSULTATIONS : referenced_by
    
    USERS {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        string role
        timestamp created_at
        timestamp last_login
        boolean is_active
    }
    
    CONSULTATIONS {
        uuid id PK
        uuid user_id FK
        string title
        string category
        timestamp started_at
        timestamp ended_at
        string status
        json metadata
    }
    
    MESSAGES {
        uuid id PK
        uuid consultation_id FK
        string sender_type
        text content
        json ai_context
        timestamp created_at
        boolean is_flagged
    }
    
    DOCUMENTS {
        uuid id PK
        uuid user_id FK
        string file_name
        string file_url
        string file_type
        integer file_size
        string category
        timestamp uploaded_at
        json metadata
    }
    
    SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        string plan_type
        timestamp start_date
        timestamp end_date
        string status
        json payment_info
    }
```

### 6.2 Data Definition Language

**Users Table**
```sql
-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE
);

-- Create indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_created_at ON users(created_at);
```

**Consultations Table**
```sql
-- Create consultations table
CREATE TABLE consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ended_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_consultations_user_id ON consultations(user_id);
CREATE INDEX idx_consultations_status ON consultations(status);
CREATE INDEX idx_consultations_category ON consultations(category);
CREATE INDEX idx_consultations_created_at ON consultations(created_at DESC);
```

**Messages Table**
```sql
-- Create messages table
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consultation_id UUID NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
    sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('user', 'ai', 'system')),
    content TEXT NOT NULL,
    ai_context JSONB DEFAULT '{}',
    is_flagged BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_messages_consultation_id ON messages(consultation_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_messages_sender_type ON messages(sender_type);
```

**Documents Table**
```sql
-- Create documents table
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_size INTEGER NOT NULL,
    category VARCHAR(100),
    metadata JSONB DEFAULT '{}',
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_deleted BOOLEAN DEFAULT false
);

-- Create indexes
CREATE INDEX idx_documents_user_id ON documents(user_id);
CREATE INDEX idx_documents_category ON documents(category);
CREATE INDEX idx_documents_uploaded_at ON documents(uploaded_at DESC);
```

**Row Level Security (RLS) Policies**
```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

-- Consultations policies
CREATE POLICY "Users can view own consultations" ON consultations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create consultations" ON consultations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own consultations" ON consultations FOR UPDATE USING (auth.uid() = user_id);

-- Messages policies
CREATE POLICY "Users can view messages in own consultations" ON messages FOR SELECT USING (
    consultation_id IN (SELECT id FROM consultations WHERE user_id = auth.uid())
);

-- Documents policies
CREATE POLICY "Users can view own documents" ON documents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can upload documents" ON documents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own documents" ON documents FOR UPDATE USING (auth.uid() = user_id);

-- Grant permissions
GRANT SELECT ON users TO authenticated;
GRANT UPDATE ON users TO authenticated;
GRANT ALL ON consultations TO authenticated;
GRANT ALL ON messages TO authenticated;
GRANT ALL ON documents TO authenticated;
```

## 7. Environment Configuration

### Frontend Environment Variables
```
VITE_SUPABASE_URL=https://zeelivgczlnukngtgsem.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InplZWxpdmdjemxudWtuZ3Rnc2VtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwNjk3NDgsImV4cCI6MjA4NjY0NTc0OH0.TlW3R-w5wUNoHPXhLOT02If94DNaQVz1ItCQLBMAhqY
VITE_APP_NAME="Kawkab AI Law Bot"
VITE_APP_URL=http://localhost:5173
VITE_AI_API_URL=https://api.kawkab-ai.com
```

### Security Considerations
- All API keys stored in environment variables
- JWT token rotation implemented
- Rate limiting on all endpoints
- Input validation and sanitization
- HTTPS enforcement
- CORS properly configured
- SQL injection prevention through parameterized queries