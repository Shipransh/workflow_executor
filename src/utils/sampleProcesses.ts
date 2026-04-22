import { WorkflowProcess } from "../types/workflow";

export const SAMPLE_PROCESSES: WorkflowProcess[] = [
  {
    schemaVersion: "1.0",
    id: "support-triage-001",
    name: "Customer Support Case Triage",
    description: "Systematic process for triaging incoming customer support cases and routing to appropriate team",
    version: "1.2",
    status: "published",
    ownerTeam: "Support Operations",
    tags: ["support", "triage", "customer-service"],
    startNodeId: "triage-start",
    createdAt: "2024-01-15T10:30:00Z",
    updatedAt: "2024-03-22T14:20:00Z",
    estimatedMinutes: 15,
    dataModel: [
      {
        fieldId: "customer_name",
        label: "Customer Name",
        type: "text",
        required: true,
        description: "Full name of the customer filing the support case",
      },
      {
        fieldId: "case_category",
        label: "Case Category",
        type: "select",
        required: true,
        options: ["Billing", "Technical", "Product", "Account", "Other"],
        description: "Primary category of the support issue",
      },
      {
        fieldId: "issue_description",
        label: "Issue Description",
        type: "textarea",
        required: true,
        description: "Detailed description of the customer's issue",
      },
      {
        fieldId: "priority_level",
        label: "Priority Level",
        type: "select",
        required: true,
        options: ["Low", "Medium", "High", "Critical"],
        description: "Severity/urgency of the issue",
      },
      {
        fieldId: "customer_account_status",
        label: "Customer Account Status",
        type: "select",
        required: true,
        options: ["Active", "Inactive", "Suspended", "Trial"],
        description: "Current status of the customer account",
      },
      {
        fieldId: "assigned_to",
        label: "Assigned To",
        type: "text",
        required: false,
        description: "Team member assigned (if applicable)",
      },
    ],
    nodes: [
      {
        nodeId: "triage-start",
        type: "task",
        title: "Case Received",
        instructions: "A new support case has been received. Review the case header and prepare for intake. Ensure the case ID is logged and timestamp recorded.",
      },
      {
        nodeId: "capture-customer-info",
        type: "data-capture",
        title: "Capture Customer & Issue Information",
        instructions: "Enter the customer details and a comprehensive description of their issue. This information will be used to determine routing.",
        fieldIds: ["customer_name", "case_category", "issue_description", "priority_level", "customer_account_status"],
        allowSkip: false,
      },
      {
        nodeId: "evaluate-priority",
        type: "decision",
        title: "Is this a Critical Priority Issue?",
        instructions: "Determine if the issue requires immediate escalation (critical priority = high impact, many customers affected, or service down)",
      },
      {
        nodeId: "critical-escalation",
        type: "approval",
        title: "Escalate to Manager",
        instructions: "Critical issues require manager approval before assignment. Please notify the support manager immediately.",
        requiredRole: "support-manager",
        sla: {
          minutesToApprove: 15,
          escalationNodeId: "priority-queue",
        },
      },
      {
        nodeId: "check-account-status",
        type: "decision",
        title: "Is customer account in good standing?",
        instructions: "Verify the customer account status. Suspended or inactive accounts require special handling.",
      },
      {
        nodeId: "account-review",
        type: "task",
        title: "Review Account History",
        instructions: "Pull up customer account history and recent interactions. Check for patterns of abuse or legitimate concerns.",
      },
      {
        nodeId: "assign-team",
        type: "data-capture",
        title: "Assign to Appropriate Team",
        instructions: "Select the team responsible for handling this category of issue.",
        fieldIds: ["assigned_to"],
        allowSkip: false,
      },
      {
        nodeId: "case-routed",
        type: "terminal",
        title: "Case Routed Successfully",
        outcome: "success",
        summary: "The support case has been triaged and assigned to the appropriate team. The customer will be contacted within the SLA window.",
      },
      {
        nodeId: "case-escalated",
        type: "terminal",
        title: "Case Escalated",
        outcome: "escalated",
        summary: "This case has been escalated due to critical priority or account issues. Escalation team has been notified.",
      },
    ],
    transitions: [
      { id: "t1", fromNodeId: "triage-start", toNodeId: "capture-customer-info" },
      { id: "t2", fromNodeId: "capture-customer-info", toNodeId: "evaluate-priority" },
      {
        id: "t3",
        fromNodeId: "evaluate-priority",
        toNodeId: "critical-escalation",
        condition: {
          type: "field-based",
          expressions: [{ fieldId: "priority_level", operator: "equals", value: "Critical" }],
        },
        label: "Yes - Critical Priority",
      },
      {
        id: "t4",
        fromNodeId: "evaluate-priority",
        toNodeId: "check-account-status",
        condition: {
          type: "field-based",
          expressions: [{ fieldId: "priority_level", operator: "notEquals", value: "Critical" }],
        },
        label: "No - Route Normally",
      },
      { id: "t5", fromNodeId: "critical-escalation", toNodeId: "case-escalated" },
      {
        id: "t6",
        fromNodeId: "check-account-status",
        toNodeId: "account-review",
        condition: {
          type: "field-based",
          expressions: [{ fieldId: "customer_account_status", operator: "notEquals", value: "Active" }],
        },
        label: "No - Account Issue",
      },
      {
        id: "t7",
        fromNodeId: "check-account-status",
        toNodeId: "assign-team",
        condition: {
          type: "field-based",
          expressions: [{ fieldId: "customer_account_status", operator: "equals", value: "Active" }],
        },
        label: "Yes - Good Standing",
      },
      { id: "t8", fromNodeId: "account-review", toNodeId: "assign-team" },
      { id: "t9", fromNodeId: "assign-team", toNodeId: "case-routed" },
    ],
  },
];

export async function initializeSampleProcesses() {
  // In a real app, this would load from storage. For now, just export the samples.
  return SAMPLE_PROCESSES;
}
