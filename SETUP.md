# Workflow Executor - Setup & Installation Guide

## Prerequisites

- Chrome browser (version 115+)
- Node.js 16+ (for development build)
- npm or yarn

---

## Installation (Development Mode)

### Step 1: Install Dependencies

```bash
cd web-extension
npm install
```

### Step 2: Build the Extension

```bash
npm run build
```

This creates an optimized build in the `dist/` folder.

### Step 3: Load in Chrome

1. **Open Chrome Extensions Page**
   - Open Chrome
   - Go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)

2. **Load Unpacked Extension**
   - Click "Load unpacked"
   - Navigate to `/Users/shipransh/Desktop/VS Code/web-extension/dist`
   - Select the folder
   - The extension should now appear in your extensions list

### Step 4: Verify Installation

1. Click the extension icon in your Chrome toolbar
2. Click "Open" to launch the side panel
3. You should see the "Process Library" view

---

## Project Structure

```
web-extension/
├── manifest.json              # Extension configuration
├── public/
│   └── side-panel.html       # HTML entry point
├── src/
│   ├── index.tsx             # React entry point
│   ├── components/
│   │   ├── App.tsx           # Main app component
│   │   ├── ProcessLibrary.tsx   # Process management UI
│   │   ├── GuidedExecutionView.tsx # Workflow execution UI
│   │   ├── WorkflowView.tsx   # Workflow overview
│   │   └── NotesPanel.tsx     # Notes management
│   ├── engine/
│   │   ├── workflowEngine.ts  # Execution logic
│   │   └── validator.ts       # Process validation
│   ├── storage/
│   │   └── chromeStorage.ts   # Chrome Storage API
│   ├── types/
│   │   ├── workflow.ts        # Workflow schema
│   │   └── execution.ts       # Execution state
│   ├── utils/
│   │   └── sampleProcesses.ts # Sample processes
│   └── styles/
│       └── index.css          # Tailwind CSS
├── DESIGN.md                  # Architecture & design
├── STANDARD_WORK.md           # How to create processes
├── SAMPLE_PROCESSES.json      # Example process files
└── package.json
```

---

## Using the Extension

### Load a Process

1. **Open the Extension**
   - Click the extension icon in your toolbar
   - The side panel opens

2. **Upload a Process**
   - Click "+ Upload New Process"
   - Select a JSON file containing a process definition
   - The file is validated and stored locally
   - If successful, the process appears in the library

3. **Execute a Process**
   - Click "Load & Execute" on a process
   - You're taken to the guided execution view
   - Follow the on-screen instructions

### Execute a Workflow

1. **Guided Execution View** shows:
   - Current step and progress
   - Step-by-step instructions
   - Input fields or decision buttons (depending on node type)
   - Previous notes for context

2. **Navigation**
   - Click decision buttons to branch
   - Fill required fields in data-capture steps
   - Click "Next" to advance
   - Click "Back" to return to previous step

3. **Add Notes**
   - At the bottom of each step, add contextual notes
   - Notes are timestamped and stored locally
   - Notes persist across sessions

4. **Side Panel**
   - **Workflow Overview**: See all steps, completion status
   - **Notes**: View all notes from this execution

---

## Configuration

### Build Configuration (Vite)

Create `vite.config.ts` in the project root if building for production:

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
  }
})
```

### Manifest Configuration

Edit `manifest.json` to customize:
- `name`: Extension name shown in Chrome
- `description`: Short description of the extension
- `version`: Version number (increment when updating)
- `icons`: Path to extension icons

---

## Creating Sample Processes

To load sample processes automatically on first run:

1. **Copy Sample Processes**
   ```bash
   # Sample processes are in SAMPLE_PROCESSES.json
   # These are three complete example processes
   ```

2. **Upload Manually via UI**
   - Use the "Upload New Process" feature
   - Select one or more process JSON files

3. **Programmatically (For Development)**
   - Edit `src/utils/sampleProcesses.ts`
   - Add processes to the SAMPLE_PROCESSES array
   - They'll be available when extension loads

---

## Data Storage

The extension stores data locally using Chrome's Storage API:

### Storage Keys

```
process:{processId}           # Stored process definitions
process-library               # Index of all stored processes
execution:{processId}         # Active execution state
notes:{processId}            # Notes from executions
```

**Storage Quota**: Chrome allows ~10MB per extension locally. For MVP, this is sufficient.

**Clearing Data**: 
- Go to `chrome://extensions/`
- Find the extension, click "Details"
- Scroll down to "Storage"
- Click "Manage" → "Clear all"

---

## Development Workflow

### Hot Reload (Optional)

For development with hot reload:

```bash
npm run dev
```

Then, load the dev server output as unpacked extension.

### Type Checking

```bash
npm run type-check
```

### Building for Production

```bash
npm run build
```

Output will be in `dist/` folder, ready to package or upload to Chrome Web Store.

---

## Troubleshooting

### Extension Doesn't Appear
- Check that you enabled "Developer mode" on `chrome://extensions/`
- Check browser console for errors: Right-click → Inspect → Console tab
- Try reloading the extension: In extensions page, click the refresh icon

### "Validation failed" When Uploading Process
- Check your JSON syntax (use a JSON validator)
- Ensure all required fields are present
- Verify all node IDs and field IDs are unique
- Check that all referenced nodes exist
- See STANDARD_WORK.md for detailed validation rules

### Can't Find Process After Upload
- Refresh the extension: Go to extensions page, click refresh
- Check Chrome developer tools for errors
- Verify the process was saved: Open DevTools → Application → Local Storage

### Process Won't Advance to Next Step
- Check if there are validation errors (red boxes below step)
- Fill all required fields
- Some nodes may require manual data entry before "Next" is enabled

### Notes Not Saving
- Check if browser storage quota is exceeded (unlikely for MVP)
- Verify no browser extensions are blocking local storage
- Try clearing extension data and reloading

---

## Testing the Extension

### Test Suite (Optional)

Create test files in `src/__tests__/`:

```typescript
// Example: workflowEngine.test.ts
import { WorkflowEngine } from '../engine/workflowEngine';

describe('WorkflowEngine', () => {
  it('should start from the startNodeId', () => {
    // Test code here
  });
});
```

Run tests with:
```bash
npm test
```

---

## Demo Script

For client demos:

1. **Load 3 Sample Processes** (pre-uploaded)
2. **Execute Customer Support Triage**:
   - Enter test customer name: "John Doe"
   - Select category: "Billing"
   - Select priority: "Critical"
   - See branching to escalation
   - Add a note about the customer's history
   - Complete the process

3. **Execute Refund Approval**:
   - Enter refund amount: $750 (triggers manager approval)
   - Show the approval node
   - Enter customer history: "1-2 times"
   - Process refund
   - Show notes panel with all captured interactions

4. **Highlight**:
   - Notes functionality (current URL, timestamp)
   - Workflow overview showing all steps
   - How to go back and revise decisions
   - Storage is local (works offline)

---

## Packaging for Distribution

To submit to Chrome Web Store:

1. **Create a package**:
   ```bash
   # Zip the dist/ folder
   zip -r workflow-executor.zip dist/
   ```

2. **Create developer account** at https://chrome.google.com/webstore/

3. **Upload package** and fill in:
   - Screenshots
   - Category (Productivity)
   - Description
   - Privacy policy (if needed)

4. **Publish** (review takes 1-3 days typically)

---

## Updating the Extension

1. **Increment version** in manifest.json
2. **Rebuild**: `npm run build`
3. **Test**: Verify in Chrome
4. **Deploy**: Zip and re-upload to Web Store (or manually load)

---

## Support & Feedback

- **Issues**: Check DESIGN.md and STANDARD_WORK.md
- **Extension Debugging**: Right-click extension → Inspect
- **Storage Issues**: Use Chrome DevTools → Application → Local Storage
- **Process Validation**: See STANDARD_WORK.md validation checklist

---

## Next Steps

1. Install dependencies: `npm install`
2. Build the extension: `npm run build`
3. Load in Chrome via `chrome://extensions/`
4. Start using!

Enjoy building workflows!
