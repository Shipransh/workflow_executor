import { WorkflowProcess, WorkflowNode, Transition, FieldExpression } from "../types/workflow";
import { ExecutionState, Note } from "../types/execution";

export class WorkflowEngine {
  private process: WorkflowProcess;
  private state: ExecutionState;

  constructor(process: WorkflowProcess, existingState?: ExecutionState) {
    this.process = process;
    if (existingState) {
      this.state = existingState;
    } else {
      this.state = this.initializeState();
    }
  }

  private initializeState(): ExecutionState {
    return {
      processId: this.process.id,
      processName: this.process.name,
      processVersion: this.process.version,
      currentNodeId: this.process.startNodeId,
      completedNodeIds: [],
      capturedData: {},
      startedAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      notes: [],
      nodeVisitCount: { [this.process.startNodeId]: 1 },
      isCompleted: false,
    };
  }

  getState(): ExecutionState {
    return { ...this.state };
  }

  getCurrentNode(): WorkflowNode {
    const node = this.process.nodes.find((n) => n.nodeId === this.state.currentNodeId);
    if (!node) throw new Error(`Node ${this.state.currentNodeId} not found`);
    return node;
  }

  getNodeById(nodeId: string): WorkflowNode {
    const node = this.process.nodes.find((n) => n.nodeId === nodeId);
    if (!node) throw new Error(`Node ${nodeId} not found`);
    return node;
  }

  private getTransitionsFromNode(nodeId: string): Transition[] {
    return this.process.transitions.filter((t) => t.fromNodeId === nodeId);
  }

  private evaluateCondition(fieldExpression: FieldExpression): boolean {
    const value = this.state.capturedData[fieldExpression.fieldId];

    switch (fieldExpression.operator) {
      case "equals":
        return value === fieldExpression.value;
      case "notEquals":
        return value !== fieldExpression.value;
      case "greaterThan":
        return Number(value) > Number(fieldExpression.value);
      case "lessThan":
        return Number(value) < Number(fieldExpression.value);
      case "contains":
        return String(value).includes(String(fieldExpression.value || ""));
      case "isEmpty":
        return value === null || value === undefined || value === "";
      case "isNotEmpty":
        return value !== null && value !== undefined && value !== "";
      default:
        return false;
    }
  }

  private evaluateTransition(transition: Transition): boolean {
    if (!transition.condition) return true; // No condition means always transition

    if (transition.condition.type === "always") return true;

    if (!transition.condition.expressions || transition.condition.expressions.length === 0) return true;

    const logic = transition.condition.logic || "AND";

    if (logic === "AND") {
      return transition.condition.expressions.every((expr) => this.evaluateCondition(expr));
    } else if (logic === "OR") {
      return transition.condition.expressions.some((expr) => this.evaluateCondition(expr));
    }

    return false;
  }

  private getNextNodeId(): string | null {
    const transitions = this.getTransitionsFromNode(this.state.currentNodeId);

    for (const transition of transitions) {
      if (this.evaluateTransition(transition)) {
        return transition.toNodeId;
      }
    }

    return null;
  }

  captureData(data: Record<string, any>): void {
    this.state.capturedData = { ...this.state.capturedData, ...data };
    this.state.lastActivityAt = new Date().toISOString();
  }

  private validateCurrentNodeData(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const currentNode = this.getCurrentNode();

    if (currentNode.type === "data-capture") {
      const dcNode = currentNode as any;
      for (const fieldId of dcNode.fieldIds) {
        const field = this.process.dataModel.find((f) => f.fieldId === fieldId);
        if (field && field.required && !dcNode.allowSkip) {
          if (this.state.capturedData[fieldId] === undefined || this.state.capturedData[fieldId] === "") {
            errors.push(`Required field "${field.label}" is not filled`);
          }
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }

  canAdvance(): boolean {
    const validation = this.validateCurrentNodeData();
    return validation.valid;
  }

  getValidationErrors(): string[] {
    const validation = this.validateCurrentNodeData();
    return validation.errors;
  }

  advance(): void {
    if (!this.canAdvance()) {
      throw new Error("Cannot advance: validation errors exist");
    }

    const currentNode = this.getCurrentNode();

    if (currentNode.type === "decision") {
      // For decision nodes, check if there are multiple branches
      const nextNodeId = this.getNextNodeId();
      if (nextNodeId) {
        this.markNodeCompleted(this.state.currentNodeId);
        this.transitionToNode(nextNodeId);
      }
    } else if (currentNode.type === "approval") {
      // Auto-advance approval nodes (mock approval)
      this.markNodeCompleted(this.state.currentNodeId);
      const nextNodeId = this.getNextNodeId();
      if (nextNodeId) {
        this.transitionToNode(nextNodeId);
      }
    } else if (currentNode.type === "terminal") {
      this.state.isCompleted = true;
      this.markNodeCompleted(this.state.currentNodeId);
    } else {
      // For task and data-capture nodes
      this.markNodeCompleted(this.state.currentNodeId);
      const nextNodeId = this.getNextNodeId();
      if (nextNodeId) {
        this.transitionToNode(nextNodeId);
      }
    }

    this.state.lastActivityAt = new Date().toISOString();
  }

  private transitionToNode(nodeId: string): void {
    this.state.currentNodeId = nodeId;
    this.state.nodeVisitCount[nodeId] = (this.state.nodeVisitCount[nodeId] || 0) + 1;

    // Check for likely infinite loop
    if (this.state.nodeVisitCount[nodeId] > 5) {
      console.warn(`Node ${nodeId} visited ${this.state.nodeVisitCount[nodeId]} times - possible loop`);
    }
  }

  private markNodeCompleted(nodeId: string): void {
    if (!this.state.completedNodeIds.includes(nodeId)) {
      this.state.completedNodeIds.push(nodeId);
    }
  }

  goBack(): void {
    if (this.state.completedNodeIds.length === 0) return;

    const previousNodeId = this.state.completedNodeIds[this.state.completedNodeIds.length - 1];
    this.state.currentNodeId = previousNodeId;
    this.state.completedNodeIds.pop();
    this.state.lastActivityAt = new Date().toISOString();
  }

  addNote(text: string, currentUrl?: string): Note {
    const note: Note = {
      id: `note-${Date.now()}`,
      nodeId: this.state.currentNodeId,
      stepNumber: this.state.completedNodeIds.length + 1,
      timestamp: new Date().toISOString(),
      text,
      currentUrl,
      currentDomain: currentUrl ? new URL(currentUrl).hostname : undefined,
    };

    this.state.notes.push(note);
    this.state.lastActivityAt = new Date().toISOString();
    return note;
  }

  getNodeProgress(): { current: number; total: number } {
    return {
      current: this.state.completedNodeIds.length + 1,
      total: this.process.nodes.length,
    };
  }

  getAllNodes(): WorkflowNode[] {
    return this.process.nodes;
  }

  getNextTransitions(): Transition[] {
    return this.getTransitionsFromNode(this.state.currentNodeId);
  }

  getDataModel() {
    return this.process.dataModel;
  }

  getProcess() {
    return this.process;
  }
}
