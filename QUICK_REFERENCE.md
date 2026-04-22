# 🚀 Quick Reference Card

## Get Started in 30 Seconds

```bash
cd web-extension
npm install
npm run build
# Load dist/ in chrome://extensions/
```

## Documentation Map

| Need | Document | Time |
|------|----------|------|
| Overview | START_HERE.md | 5 min |
| Install | SETUP.md | 10 min |
| Architecture | DESIGN.md | 30 min |
| Create Process | STANDARD_WORK.md | 20 min |
| Demo Script | EXECUTIVE_SUMMARY.md | 5 min |
| What's Included | DELIVERABLES.md | 10 min |
| Project Summary | PROJECT_SUMMARY.txt | 5 min |

## File Locations

```
web-extension/
├── src/components/     → React UI (5 components)
├── src/engine/         → Workflow execution logic
├── src/storage/        → Chrome Storage wrapper
├── src/types/          → TypeScript definitions
└── public/             → Extension HTML entry point
```

## Key Commands

```bash
npm install              # Install dependencies
npm run build            # Build for Chrome
npm run type-check       # Check TypeScript
npm run dev              # Dev server (optional)
npm run preview          # Preview build
```

## Sample Processes

1. **Customer Support Triage** - 9 steps, branching
2. **Refund Approval** - 12 steps, approval gates, fraud detection
3. **Account Recovery** - 12 steps, 4 verification paths

Load via: Extension UI → Upload New Process → Select SAMPLE_PROCESSES.json

## Node Types

| Type | Use | Example |
|------|-----|---------|
| task | Manual step | "Review record" |
| data-capture | User input | "Enter name" |
| decision | Branch point | "Amount > $500?" |
| approval | Gate | "Manager approval" |
| terminal | End | "Process complete" |

## Transition Operators

```
equals, notEquals, greaterThan, lessThan
contains, isEmpty, isNotEmpty, always
```

## Data Field Types

```
text, email, number, textarea
select, date, checkbox
```

## Storage Keys

```
process:{id}           → Process definition
process-library        → Index of all processes
execution:{id}         → Active execution state
notes:{id}            → Notes from execution
```

## Demo Talking Points

1. **No Backend** - Everything local, works offline
2. **Deterministic** - Rules-based routing, not AI
3. **Extensible** - Add node types, operators easily
4. **Type-Safe** - 100% TypeScript, catch errors early
5. **Client-Side** - Secure, no data leaves computer

## Common Tasks

### Upload a Process
1. Click extension icon → side panel opens
2. Click "+ Upload New Process"
3. Select JSON file
4. System validates and stores
5. Process appears in library

### Execute a Workflow
1. Click "Load & Execute" on process
2. Follow step-by-step instructions
3. Fill forms or click decision buttons
4. Add notes for context
5. Reach terminal node to complete

### Create Your Own Process
1. Read STANDARD_WORK.md
2. Copy sample from SAMPLE_PROCESSES.json
3. Modify nodes, transitions, data fields
4. Validate (all references must exist)
5. Upload and test

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Extension doesn't load | Enable "Developer mode" in chrome://extensions/ |
| Validation fails | Check STANDARD_WORK.md validation checklist |
| Process won't advance | Fill all required fields (red text indicates required) |
| Notes not saving | Check browser storage quota (unlikely) |
| Can't find process | Refresh extension, check console for errors |

## Architecture in 60 Seconds

1. **User uploads process** (JSON file)
2. **Validator checks** all references exist
3. **Engine starts** from startNodeId
4. **User fills form** or clicks decision
5. **Engine evaluates conditions** deterministically
6. **Transitions to next node** based on rules
7. **Data captured** in ExecutionState
8. **Everything saved** to Chrome Storage
9. **Reaches terminal node** → process complete

## Checklist for First Use

- [ ] npm install
- [ ] npm run build
- [ ] Load dist/ in chrome://extensions/
- [ ] Click extension icon
- [ ] Upload sample processes
- [ ] Execute one workflow
- [ ] Add a note
- [ ] Complete process
- [ ] View notes and progress

## Performance Notes

- Build time: ~5 seconds
- Side panel: 400px wide
- Storage: ~10MB available
- Offline: ✅ Works
- Backend: ❌ Not required
- Demo time: 30 minutes

## What's Next

1. **This week**: Build and test, run demo
2. **Next week**: Create custom processes, integrate
3. **Future**: Add backend, Salesforce sync, team collab

---

**Status**: ✅ Production-ready  
**Version**: 1.0.0  
**Questions?**: Check relevant documentation above
