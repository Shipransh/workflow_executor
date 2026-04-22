// Workflow Schema v1.0 - Type definitions

export interface WorkflowProcess {
  schemaVersion: "1.0";
  id: string;
  name: string;
  description: string;
  version: string;
  status: "draft" | "published" | "deprecated";
  ownerTeam: string;
  tags: string[];
  startNodeId: string;
  dataModel: DataModelField[];
  nodes: WorkflowNode[];
  transitions: Transition[];
  estimatedMinutes?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DataModelField {
  fieldId: string;
  label: string;
  type: "text" | "email" | "number" | "select" | "textarea" | "date" | "checkbox";
  required: boolean;
  description?: string;
  options?: string[];
  validation?: ValidationRule;
  defaultValue?: string | number | boolean;
}

export interface ValidationRule {
  type: "regex" | "minLength" | "maxLength" | "pattern" | "custom";
  rule: string;
  message: string;
}

export type WorkflowNode = TaskNode | DataCaptureNode | DecisionNode | ApprovalNode | TerminalNode;

export interface BaseNode {
  nodeId: string;
  type: "task" | "data-capture" | "decision" | "approval" | "terminal";
  title: string;
  instructions: string;
}

export interface TaskNode extends BaseNode {
  type: "task";
  expectedDuration?: number;
}

export interface DataCaptureNode extends BaseNode {
  type: "data-capture";
  fieldIds: string[];
  allowSkip: boolean;
}

export interface DecisionNode extends BaseNode {
  type: "decision";
}

export interface ApprovalNode extends BaseNode {
  type: "approval";
  requiredRole: string;
  sla?: {
    minutesToApprove: number;
    escalationNodeId?: string;
  };
}

export interface TerminalNode extends BaseNode {
  type: "terminal";
  outcome: "success" | "escalated" | "rejected" | "cancelled";
  summary: string;
}

export interface Transition {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  condition?: Condition;
  label?: string;
}

export interface Condition {
  type: "field-based" | "always";
  expressions?: FieldExpression[];
  logic?: "AND" | "OR";
}

export interface FieldExpression {
  fieldId: string;
  operator: "equals" | "notEquals" | "greaterThan" | "lessThan" | "contains" | "isEmpty" | "isNotEmpty";
  value?: string | number | boolean;
}
