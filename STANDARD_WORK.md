# Standard Work: Creating Workflow Processes

This guide explains how to create and edit process JSON files for the Workflow Executor Chrome extension.

---

## 1. PROCESS JSON STRUCTURE

Every process file is a JSON object with this top-level structure:

```json
{
  "schemaVersion": "1.0",
  "id": "unique-process-id",
  "name": "Process Name",
  "description": "Brief description",
  "version": "1.0",
  "status": "published",
  "ownerTeam": "Team Name",
  "tags": ["tag1", "tag2"],
  "startNodeId": "node-id-of-first-step",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-03-22T14:20:00Z",
  "estimatedMinutes": 15,
  "dataModel": [...],
  "nodes": [...],
  "transitions": [...]
}
```

### Metadata Fields

| Field | Type | Required | Example | Notes |
|-------|------|----------|---------|-------|
| `schemaVersion` | string | Yes | `"1.0"` | Must be exactly "1.0" |
| `id` | string | Yes | `"support-triage-001"` | Unique identifier. Use kebab-case. Must be unique across all processes. |
| `name` | string | Yes | `"Customer Support Triage"` | Display name shown in process library |
| `description` | string | Yes | `"Process for triaging..."` | Brief description of what the process does |
| `version` | string | Yes | `"1.2"` | Semantic versioning (major.minor) |
| `status` | string | Yes | `"published"` | One of: "draft", "published", "deprecated" |
| `ownerTeam` | string | Yes | `"Support Operations"` | Team responsible for this process |
| `tags` | array | Yes | `["support", "triage"]` | Keywords for filtering. Use lowercase. |
| `startNodeId` | string | Yes | `"case-intake"` | The nodeId of the first step users will see |
| `createdAt` | string | Yes | ISO 8601 timestamp | When the process was created |
| `updatedAt` | string | Yes | ISO 8601 timestamp | When the process was last modified |
| `estimatedMinutes` | number | No | `15` | Expected duration for a full execution |
| `dataModel` | array | Yes | `[...]` | Defines all data fields that can be captured (see below) |
| `nodes` | array | Yes | `[...]` | The steps in the process (see below) |
| `transitions` | array | Yes | `[...]` | Rules for moving between steps (see below) |

---

## 2. DATA MODEL

The data model defines all fields that can be captured from the user during the process.

### Data Field Definition

```json
{
  "fieldId": "customer_email",
  "label": "Customer Email",
  "type": "text",
  "required": true,
  "description": "Email address provided by customer",
  "options": null,
  "validation": null,
  "defaultValue": null
}
```

### Field Types

| Type | UI Element | Use Case |
|------|-----------|----------|
| `text` | Text input | Names, IDs, short text |
| `email` | Email input | Email addresses (validates format) |
| `number` | Number input | Prices, quantities, counts |
| `textarea` | Multi-line text | Long descriptions, notes |
| `select` | Dropdown | Choose from predefined options |
| `date` | Date picker | Dates, deadlines |
| `checkbox` | Checkbox | Boolean yes/no |

### Complete Field Example

```json
{
  "fieldId": "refund_amount",
  "label": "Refund Amount ($)",
  "type": "number",
  "required": true,
  "description": "Total refund amount in USD",
  "options": null,
  "validation": {
    "type": "regex",
    "rule": "^[0-9]+(\\.[0-9]{2})?$",
    "message": "Must be a valid USD amount"
  },
  "defaultValue": null
}
```

### Field with Select Options

```json
{
  "fieldId": "case_category",
  "label": "Case Category",
  "type": "select",
  "required": true,
  "description": "Primary category of support issue",
  "options": ["Billing", "Technical", "Product", "Account", "Other"],
  "validation": null,
  "defaultValue": "Other"
}
```

---

## 3. NODES (STEPS)

Nodes are the individual steps in a workflow. There are 5 types:

### Task Node

A step that doesn't require user input. User reviews instructions and clicks Next.

```json
{
  "nodeId": "review-order",
  "type": "task",
  "title": "Review Customer Order",
  "instructions": "Pull up the order in our system and verify the items, quantities, and shipping address."
}
```

### Data Capture Node

A step where the user fills in a form. Requires them to complete required fields.

```json
{
  "nodeId": "capture-details",
  "type": "data-capture",
  "title": "Enter Customer Details",
  "instructions": "Fill in all customer information below.",
  "fieldIds": ["customer_name", "customer_email", "issue_description"],
  "allowSkip": false
}
```

- `fieldIds`: Array of field IDs from the dataModel that should be captured at this step
- `allowSkip`: If `true`, user can proceed without filling all fields. If `false`, all required fields must be filled.

### Decision Node

A step that branches to different paths based on conditions.

```json
{
  "nodeId": "check-amount",
  "type": "decision",
  "title": "Is refund amount greater than $500?",
  "instructions": "Determine if this requires manager approval based on the refund amount."
}
```

Decision nodes don't have direct "next steps"—transitions define the branches.

### Approval Node

A step that requires approval from a specific role (manager, team lead, etc.). UI shows this as a gate that must be passed.

```json
{
  "nodeId": "manager-approval",
  "type": "approval",
  "title": "Manager Approval Required",
  "instructions": "This refund amount requires manager review and approval.",
  "requiredRole": "billing-manager",
  "sla": {
    "minutesToApprove": 60,
    "escalationNodeId": "escalate-to-director"
  }
}
```

- `requiredRole`: Name of the role that can approve (e.g., "support-manager", "billing-director")
  - **Note**: In MVP, approval is simulated (no real authentication). In real usage, integrate with your auth system.
- `sla`: Optional. Defines SLA timer and escalation path if not approved in time.

### Terminal Node

The final step of a process. Process stops here.

```json
{
  "nodeId": "case-closed",
  "type": "terminal",
  "title": "Case Closed Successfully",
  "outcome": "success",
  "summary": "The refund has been processed and the customer has been notified."
}
```

- `outcome`: One of: "success", "escalated", "rejected", "cancelled"
- `summary`: What happened and what the user should do next

---

## 4. TRANSITIONS

Transitions define how to move from one node to another. They can be:
- **Unconditional**: Always move to the next node
- **Conditional**: Only move if a condition is true

### Unconditional Transition

```json
{
  "id": "t1",
  "fromNodeId": "case-intake",
  "toNodeId": "verify-customer",
  "condition": null,
  "label": null
}
```

### Conditional Transition (Simple)

```json
{
  "id": "t3",
  "fromNodeId": "evaluate-priority",
  "toNodeId": "escalate",
  "condition": {
    "type": "field-based",
    "expressions": [
      {
        "fieldId": "priority_level",
        "operator": "equals",
        "value": "Critical"
      }
    ],
    "logic": "AND"
  },
  "label": "Yes - Critical Priority"
}
```

### Conditional Transition (Multiple Conditions)

```json
{
  "id": "t5",
  "fromNodeId": "evaluate-refund",
  "toNodeId": "fraud-review",
  "condition": {
    "type": "field-based",
    "expressions": [
      {
        "fieldId": "refund_amount",
        "operator": "greaterThan",
        "value": 1000
      },
      {
        "fieldId": "customer_history",
        "operator": "contains",
        "value": "Abuser"
      }
    ],
    "logic": "OR"
  },
  "label": "High Value OR Suspicious History"
}
```

### Condition Operators

| Operator | Data Types | Example |
|----------|-----------|---------|
| `equals` | text, number, select | Field value exactly matches value |
| `notEquals` | text, number, select | Field value does NOT match value |
| `greaterThan` | number | Field > value (numeric comparison) |
| `lessThan` | number | Field < value (numeric comparison) |
| `contains` | text, textarea | Field string contains substring |
| `isEmpty` | all | Field is empty or undefined |
| `isNotEmpty` | all | Field has a value |

### Transition Rules (Important!)

1. **From each node, you need at least one transition** (otherwise the user gets stuck)
2. **For decision nodes**, create one transition per branch:
   ```json
   [
     { "id": "yes", "fromNodeId": "check-amount", "toNodeId": "escalate", ... },
     { "id": "no", "fromNodeId": "check-amount", "toNodeId": "auto-approve", ... }
   ]
   ```
3. **Transitions are evaluated in order**. The first transition with a matching condition is taken.
4. **If you have multiple conditions, the last one should have no condition** (serves as default):
   ```json
   { "condition": { "expressions": [...] }, "label": "High Value" },
   { "condition": null, "label": "Standard" }
   ```

---

## 5. COMMON PATTERNS

### Linear Process (No Branching)

```json
"transitions": [
  { "id": "t1", "fromNodeId": "step-1", "toNodeId": "step-2" },
  { "id": "t2", "fromNodeId": "step-2", "toNodeId": "step-3" },
  { "id": "t3", "fromNodeId": "step-3", "toNodeId": "complete" }
]
```

### Branching Based on Input

```json
"transitions": [
  {
    "id": "t1",
    "fromNodeId": "decision",
    "toNodeId": "path-a",
    "condition": {
      "type": "field-based",
      "expressions": [{ "fieldId": "choice", "operator": "equals", "value": "OptionA" }]
    },
    "label": "Option A"
  },
  {
    "id": "t2",
    "fromNodeId": "decision",
    "toNodeId": "path-b",
    "condition": null,
    "label": "Option B (Default)"
  }
]
```

### Approval Gate with Escalation

```json
{
  "nodeId": "manager-check",
  "type": "approval",
  "title": "Manager Approval",
  "requiredRole": "manager",
  "sla": {
    "minutesToApprove": 60,
    "escalationNodeId": "director-review"
  }
}
```

### Loop Back (Repeat a Step)

```json
"transitions": [
  { "id": "t1", "fromNodeId": "verify-data", "toNodeId": "next-step", "condition": { ... } },
  { "id": "t2", "fromNodeId": "verify-data", "toNodeId": "verify-data", "condition": null }
]
```

This lets users re-check data if something was wrong.

---

## 6. VALIDATION CHECKLIST

Before uploading a process, verify:

### Required Fields
- [ ] `schemaVersion` = `"1.0"`
- [ ] `id` is unique and in kebab-case
- [ ] `name` and `description` are present
- [ ] `startNodeId` matches a real node ID
- [ ] At least one node exists
- [ ] At least one transition exists

### Data Model
- [ ] All field IDs are unique
- [ ] Field IDs referenced in nodes actually exist
- [ ] Required fields are clearly marked
- [ ] Select fields have options defined

### Nodes
- [ ] All node IDs are unique
- [ ] Node titles are descriptive
- [ ] Instructions are clear and actionable
- [ ] Decision node branches are intuitive

### Transitions
- [ ] Every node has at least one outgoing transition
- [ ] All `fromNodeId` and `toNodeId` reference real nodes
- [ ] Conditions reference real field IDs
- [ ] No unreachable nodes (can reach every node from start)
- [ ] Terminal nodes have no outgoing transitions

### Common Errors

**Error**: "Node X not found in transitions"
- **Fix**: Add a transition with `fromNodeId: "X"`

**Error**: "Duplicate node IDs"
- **Fix**: Ensure all `nodeId` values are unique

**Error**: "Condition references non-existent field"
- **Fix**: Add the field to `dataModel` or fix the field ID in the condition

**Error**: "Unreachable node"
- **Fix**: Add a transition that leads to that node

---

## 7. TESTING YOUR PROCESS

1. **Export as JSON**: Save your process as `my-process.json`
2. **Load in Extension**:
   - Open the extension side panel
   - Click "Upload New Process"
   - Select your JSON file
   - If validation errors appear, review the VALIDATION CHECKLIST above
3. **Execute**: Click "Load & Execute" to walk through
4. **Test Each Branch**: For decision nodes, test both Yes and No paths
5. **Verify Data Capture**: Try skipping required fields (should fail) and filling them (should pass)

---

## 8. EDITING AN EXISTING PROCESS

To modify a process:

1. **Increment the version** in the `version` field (e.g., `"1.2"` → `"1.3"`)
2. **Update the timestamp**: Set `updatedAt` to current time in ISO 8601 format
3. **Never change the `id`** (it's the unique identifier)
4. **Test thoroughly** before uploading to production
5. **Upload as a new process** (change ID slightly if keeping old version, e.g., `support-triage-001` vs. `support-triage-002`)

---

## 9. EXAMPLES

See `SAMPLE_PROCESSES.json` for three complete, working examples:
- **Customer Support Triage**: Multi-branch decision tree
- **Refund Approval**: Complex branching with approval gates
- **Account Recovery**: Multiple verification paths

Use these as templates when building your own.

---

## 10. FAQ

**Q: Can I edit a process after uploading?**
A: Yes. Delete it from the library and upload a new version with an incremented version number.

**Q: Can nodes have more than 2 branches?**
A: Yes. Add as many transitions as needed from a decision node.

**Q: What happens if a user doesn't fill a required field?**
A: The "Next" button is disabled until all required fields are filled.

**Q: Can users go backwards in the process?**
A: Yes. The UI shows a "Back" button that moves to the previous node.

**Q: Can I have approval without an SLA?**
A: Yes. The `sla` field is optional. Approvals without SLA are just gates the user must pass.

**Q: How do I handle cases where there's no valid transition?**
A: Don't create this situation. Always ensure there's at least one valid transition out of each node.

---

## Support

For questions or issues with process creation, refer to the main DESIGN.md document or contact the product team.
