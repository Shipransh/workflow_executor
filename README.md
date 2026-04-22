# Workflow Executor - Chrome Extension MVP

A Chrome extension that enables users to execute structured operational processes using interactive, branching checklists. Designed for support agents and operations staff.

## Quick Start

```bash
# Install dependencies
npm install

# Build the extension
npm run build

# Load in Chrome (chrome://extensions/ → Load unpacked → select dist/)
```

See [SETUP.md](./SETUP.md) for detailed installation instructions.

## Key Features

- **Process Library**: Upload and manage structured JSON process definitions
- **Guided Execution**: Step-by-step UI for executing processes
- **Branching Logic**: Conditional transitions based on captured data
- **Data Capture**: Flexible form fields (text, select, number, email, etc.)
- **Decision Trees**: Multi-branch workflows with complex routing
- **Approval Gates**: SLA-aware approval nodes for governance
- **Notes & Context**: Timestamp contextual notes throughout execution
- **Workflow Overview**: Visual progress tracking
- **Local Storage**: All data stored locally (works offline)

## Project Structure

```
web-extension/
├── src/                          # Source code
│   ├── components/              # React UI components
│   ├── engine/                  # Workflow execution logic
│   ├── storage/                 # Chrome Storage API
│   ├── types/                   # TypeScript types
│   ├── utils/                   # Utilities
│   └── styles/                  # Tailwind CSS
├── public/                      # Static assets
├── manifest.json                # Extension config
├── DESIGN.md                    # Architecture & design
├── STANDARD_WORK.md             # How to create processes
├── SETUP.md                     # Installation guide
└── SAMPLE_PROCESSES.json        # Example workflows
```

## Core Concepts

### Workflow Process

A structured definition of an operational process:
- **Nodes**: Individual steps (task, data-capture, decision, approval, terminal)
- **Transitions**: Rules for moving between nodes
- **Data Model**: Typed fields that can be captured
- **Metadata**: Version, status, tags, ownership

### Execution State

Runtime state during process execution:
- Current node
- Completed nodes
- Captured data
- Notes with timestamps
- Visit count for loop detection

### Workflow Engine

Core execution logic that:
- Starts from startNodeId
- Evaluates transitions deterministically
- Validates required fields before advancing
- Tracks completion and history
- Detects potential infinite loops

## Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Chrome Storage API** - Local data persistence
- **Vite** - Build tooling

## Creating Processes

See [STANDARD_WORK.md](./STANDARD_WORK.md) for comprehensive documentation on:
- JSON schema structure
- Node types and transitions
- Condition operators
- Validation rules
- Common patterns

Example process:
```json
{
  "schemaVersion": "1.0",
  "id": "my-process",
  "name": "My Process",
  "startNodeId": "start",
  "dataModel": [...],
  "nodes": [...],
  "transitions": [...]
}
```

## Sample Processes

Three complete, working examples in [SAMPLE_PROCESSES.json](./SAMPLE_PROCESSES.json):

1. **Customer Support Triage** - Multi-branch decision tree with escalation
2. **Refund Approval** - Complex routing with approval gates and fraud checks
3. **Account Recovery** - Multiple verification paths (email, SMS, ID, security Q&A)

## Architecture Decisions

- **Client-Side Only**: No backend required, all logic runs in browser
- **Immutable Processes**: Once uploaded, processes are read-only
- **Deterministic Engine**: No ML/AI, all transitions rule-based
- **Append-Only Notes**: Notes are never deleted, creating audit trail
- **Offline-First**: Works without internet connection

## Future Improvements

- Team collaboration and approval routing
- Real authentication for approval nodes
- PDF export of execution + notes
- Process analytics (completion rate, avg time)
- Webhook integration to Salesforce
- Subflow support (nested processes)
- Version migration tooling

## Support

- **Installation**: See [SETUP.md](./SETUP.md)
- **Creating Processes**: See [STANDARD_WORK.md](./STANDARD_WORK.md)
- **Architecture**: See [DESIGN.md](./DESIGN.md)

## License

Internal use only. Contact product team for licensing questions.

---

**Status**: Production-ready MVP  
**Version**: 1.0.0  
**Last Updated**: 2024-04-22
