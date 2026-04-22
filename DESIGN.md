# Workflow Execution Chrome Extension - Design Document

## 1. PRODUCT ASSUMPTIONS

### Core Assumptions
- **Target Users**: Support agents, operations staff, BPO teams managing Salesforce
- **Data Sensitivity**: No sensitive data stored locally; users responsible for PII
- **Offline-First**: All execution happens locally; no server required
- **Process Ownership**: Single operator uploads and manages their own processes
- **Deterministic Execution**: No ML/AI; logic is explicit and rule-based
- **Demo Duration**: Assume 15-30 min demo with realistic data flow
- **Browser Scope**: Works on any website; optimized for Salesforce context

### Out of Scope (MVP)
- Multi-user teams or collaboration
- Role-based access control
- Process versioning/migration
- Approval routing (UI-only mockup allowed)
- Audit logging to backend
- Subflow reusability
- Localization

---

## 2. SYSTEM ARCHITECTURE

### High-Level Flow

```
User Upload → Process Library → Load Process → Workflow Engine → Side Panel UI
                                                         ↓
                                                   State Management
                                                   (Chrome Storage)
```

### Component Breakdown

| Component | Responsibility | Tech |
|-----------|-----------------|------|
| **Manifest V3** | Extension config, permissions | JSON |
| **Side Panel** | Primary UI surface | React + Tailwind |
| **Workflow Engine** | Execution logic, state transitions | TypeScript |
| **Storage Layer** | Process library, execution state, notes | Chrome Storage API |
| **React Components** | Guided execution, workflow viz, process mgmt | React 18 + TS |
| **Validator** | Schema validation | JSON Schema + custom |

### Key Design Decisions

1. **No Backend**: All state lives in Chrome storage. Processes are JSON files uploaded locally.
2. **Side Panel Only**: No content script logic (keeps execution scoped). Side panel is the "control tower."
3. **Immutable Processes**: Once uploaded, processes are read-only. New versions are separate uploads.
4. **Append-Only Audit**: Notes are never deleted, only marked archived.
5. **Deterministic Engine**: Every transition is a rule; no fuzzy matching or AI.

---

## 3. WORKFLOW SCHEMA DEFINITION

### SchemaVersion: 1.0

```typescript
interface WorkflowProcess {
  // Metadata
  schemaVersion: "1.0";
  id: string; // unique process identifier
  name: string;
  description: string;
  version: string; // semver
  status: "draft" | "published" | "deprecated";
  ownerTeam: string;
  tags: string[]; // e.g., ["support", "refund", "escalation"]

  // Execution Config
  startNodeId: string; // first node
  dataModel: DataModelField[];
  nodes: WorkflowNode[];
  transitions: Transition[];

  // Metadata for UI/SLA
  estimatedMinutes?: number;
  createdAt: string; // ISO 8601
  updatedAt: string;
}

// Data Model: typed fields that can be captured during execution
interface DataModelField {
  fieldId: string;
  label: string;
  type: "text" | "email" | "number" | "select" | "textarea" | "date" | "checkbox";
  required: boolean;
  description?: string;
  options?: string[]; // for select type
  validation?: ValidationRule;
  defaultValue?: string | number | boolean;
}

interface ValidationRule {
  type: "regex" | "minLength" | "maxLength" | "pattern" | "custom";
  rule: string; // regex or pattern
  message: string; // error message
}

// Node Types
type WorkflowNode = TaskNode | DataCaptureNode | DecisionNode | ApprovalNode | TerminalNode;

interface BaseNode {
  nodeId: string;
  type: "task" | "data-capture" | "decision" | "approval" | "terminal";
  title: string;
  instructions: string;
}

interface TaskNode extends BaseNode {
  type: "task";
  instructions: string; // human-readable
  expectedDuration?: number; // seconds
}

interface DataCaptureNode extends BaseNode {
  type: "data-capture";
  fieldIds: string[]; // references to dataModel
  instructions: string;
  allowSkip: boolean;
}

interface DecisionNode extends BaseNode {
  type: "decision";
  instructions: string;
  // Transitions are defined separately in transitions array
}

interface ApprovalNode extends BaseNode {
  type: "approval";
  instructions: string;
  requiredRole: string; // e.g., "team-lead", "manager" (UI-only; no real auth)
  sla?: {
    minutesToApprove: number;
    escalationNodeId?: string;
  };
}

interface TerminalNode extends BaseNode {
  type: "terminal";
  outcome: "success" | "escalated" | "rejected" | "cancelled";
  summary: string; // e.g., "Case closed and customer notified"
}

// Transitions: explicit rules for moving between nodes
interface Transition {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  condition?: Condition; // if omitted, this is the default/always transition
  label?: string; // human-readable, e.g., "Refund Amount > $500"
}

interface Condition {
  type: "field-based" | "always";
  expressions?: FieldExpression[]; // all must be true (AND logic)
  logic?: "AND" | "OR"; // for multiple expressions
}

interface FieldExpression {
  fieldId: string;
  operator: "equals" | "notEquals" | "greaterThan" | "lessThan" | "contains" | "isEmpty" | "isNotEmpty";
  value?: string | number | boolean;
}
```

### Validation Rules

**On Upload:**
1. Check schemaVersion = "1.0"
2. Validate all node IDs are unique
3. Validate all transition node references exist
4. Validate startNodeId exists
5. Validate dataModel field IDs are unique
6. Validate all fieldIds in data-capture nodes exist in dataModel
7. Check for unreachable nodes (optional but good)

---

## 4. WORKFLOW ENGINE DESIGN

### ExecutionState

```typescript
interface ExecutionState {
  processId: string;
  processName: string;
  processVersion: string;
  currentNodeId: string;
  completedNodeIds: string[];
  capturedData: Record<string, any>; // fieldId -> value
  startedAt: string; // ISO 8601
  lastActivityAt: string;
  notes: Note[];
  
  // For loop detection
  nodeVisitCount: Record<string, number>;
}

interface Note {
  id: string;
  nodeId: string;
  stepNumber: number; // for reference
  timestamp: string;
  text: string;
  currentUrl?: string;
  currentDomain?: string;
}
```

### Engine Responsibilities

1. **Initialize**: Start from startNodeId, initialize empty capturedData
2. **Transition**: Evaluate all transitions from current node, select first that matches
3. **Capture**: For data-capture nodes, validate required fields before allowing next
4. **Approval**: For approval nodes, mock approval and auto-advance (or manual advance)
5. **Terminal**: End execution when terminal node is reached
6. **Loop Detection**: Track visit count per node; warn if >5 visits (likely infinite loop)
7. **State Persistence**: Save execution state to Chrome storage after every change

### Engine API

```typescript
class WorkflowEngine {
  constructor(process: WorkflowProcess);
  
  // Lifecycle
  startExecution(): ExecutionState;
  resumeExecution(state: ExecutionState): ExecutionState;
  
  // Navigation
  getNextAvailableNodes(): WorkflowNode[];
  advance(selectedNodeId?: string): ExecutionState;
  goBack(): ExecutionState;
  
  // Data
  captureData(data: Record<string, any>): ExecutionState;
  
  // Queries
  getCurrentNode(): WorkflowNode;
  getExecutionState(): ExecutionState;
  canAdvance(): boolean;
  getValidationErrors(): string[];
}
```

---

## 5. UI/UX FLOW

### View 1: Guided Execution (Primary)

**Layout:**
```
┌─────────────────────────────────────┐
│ Process: "Refund Approval"          │ ← breadcrumb
│ Step 3 of 7 | 43% Complete         │
├─────────────────────────────────────┤
│ [Decision Node]                     │
│ Is refund amount > $500?            │ ← title
│                                     │
│ Instructions:                       │
│ Review the refund request amount.   │
│ If over $500, manager approval is   │
│ required. Otherwise, auto-approve.  │
├─────────────────────────────────────┤
│ [Yes] [No]                          │ ← buttons for decision
│                                     │
│ Or if data capture:                 │
│ Reason for Return: [text field]     │
│ [Required]                          │
├─────────────────────────────────────┤
│ ← Back   [Next] →                   │ ← navigation
├─────────────────────────────────────┤
│ + Add Note                          │ ← notes
│ [note list below]                   │
└─────────────────────────────────────┘
```

**Interactions:**
- Click decision button → transitions to next node
- Fill required fields → enable Next button
- Click Next → advance to next node
- Click Back → revert to previous node
- Add Note → stores note locally
- See notes list → collapsible history

### View 2: Workflow Overview (Collapsible)

**Layout:**
```
┌─────────────────────────────────────┐
│ [v] Workflow Overview               │
├─────────────────────────────────────┤
│ ✓ Step 1: Case Received             │
│ ✓ Step 2: Check Customer History    │
│ ○ Step 3: Evaluate Refund Amount    │ ← current (highlighted)
│ ○ Step 4: Manager Approval          │
│ ○ Step 5: Issue Refund              │
│ ○ Step 6: Notify Customer           │
│ ○ Step 7: Close Case                │
│                                     │
│ Jump to: [Step 1] [Step 2] [Step 3] │ ← optional quick nav
└─────────────────────────────────────┘
```

### View 3: Decision Tree / Mermaid Diagram (Optional)

**Layout:**
```
┌─────────────────────────────────────┐
│ [v] Process Flow                    │
├─────────────────────────────────────┤
│ [Mermaid diagram rendered]          │
│ Current path highlighted in bold    │
└─────────────────────────────────────┘
```

### Process Library View

**Layout:**
```
┌─────────────────────────────────────┐
│ Process Library                     │
│ [+ Upload New Process]              │
├─────────────────────────────────────┤
│ Customer Support Triage v1.2        │
│ Status: Published | Owner: Team A   │
│ [Load] [View] [Delete]              │
├─────────────────────────────────────┤
│ Refund Approval Workflow v2.0       │
│ Status: Published | Owner: Team B   │
│ [Load] [View] [Delete]              │
├─────────────────────────────────────┤
│ Account Recovery v1.0               │
│ Status: Draft | Owner: Team C       │
│ [Load] [View] [Delete]              │
└─────────────────────────────────────┘
```

---

## 6. CHROME EXTENSION FILE STRUCTURE

```
workflow-extension/
├── manifest.json
├── public/
│   ├── icon-16.png
│   ├── icon-48.png
│   ├── icon-128.png
│   └── side-panel.html
├── src/
│   ├── types/
│   │   ├── workflow.ts        # Schema definitions
│   │   ├── execution.ts       # ExecutionState
│   │   └── storage.ts         # Storage interfaces
│   ├── engine/
│   │   ├── workflowEngine.ts  # Core execution logic
│   │   └── validator.ts       # Schema validation
│   ├── storage/
│   │   └── chromeStorage.ts   # Chrome Storage API wrapper
│   ├── components/
│   │   ├── App.tsx
│   │   ├── GuidedExecutionView.tsx
│   │   ├── WorkflowView.tsx
│   │   ├── DecisionTreeView.tsx
│   │   ├── ProcessLibrary.tsx
│   │   ├── NotesPanel.tsx
│   │   └── common/
│   │       ├── Button.tsx
│   │       ├── Modal.tsx
│   │       └── Card.tsx
│   ├── utils/
│   │   └── sampleProcesses.ts
│   ├── index.tsx
│   └── styles/
│       └── index.css
├── STANDARD_WORK.md           # How to create processes
└── SAMPLE_PROCESSES.json      # Sample process files
```

---

## 7. CHROME EXTENSION FILE DETAILS

### Permissions Required

```json
{
  "permissions": ["storage"],
  "host_permissions": []
}
```

**Note**: No host permissions needed; side panel is scoped to extension context.

### Workflow

1. User opens extension in side panel
2. Side panel loads React app
3. React app checks Chrome storage for:
   - Process library (stored processes)
   - Active execution state
4. User selects a process or resumes existing one
5. Workflow engine executes
6. UI updates with current node
7. All state persisted to Chrome storage

---

## 8. KEY IMPLEMENTATION NOTES

### Storage Keys

```
chrome.storage.local

"processes:{processId}" → WorkflowProcess (JSON)
"process-library" → ProcessLibraryIndex
"execution:{processId}" → ExecutionState
"notes:{processId}" → Note[]
```

### Demo-Specific Setup

1. Load extension in dev mode
2. Open side panel on any webpage
3. Load sample process from library
4. Walk through execution with real data
5. Show notes functionality
6. Switch processes mid-execution

### Performance Considerations

- Lazy-load Mermaid diagram (only render when view is open)
- Store execution state only on change (not every keystroke)
- Paginate notes if >100 stored
- Cache process validation results

---

## 9. FUTURE IMPROVEMENTS (Out of MVP Scope)

1. **Subflows**: Allow processes to reference other processes
2. **Team Collaboration**: Multi-user notes and approval routing
3. **Rich Approval**: Real auth for approval nodes (OAuth)
4. **Export**: Generate PDF report of execution + notes
5. **Templates**: Branching process from CSV templates
6. **Analytics**: Track completion rate, avg time, common branches
7. **Localization**: Multi-language support
8. **API Integration**: Webhook support to sync back to Salesforce
9. **Mobile**: Extend to mobile Chrome
10. **Versioning**: Track process evolution and automatic migrations

---

End of Design Document
