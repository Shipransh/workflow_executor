import { WorkflowProcess } from "../types/workflow";

export class WorkflowValidator {
  static validate(process: WorkflowProcess): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check schema version
    if (process.schemaVersion !== "1.0") {
      errors.push(`Invalid schema version: ${process.schemaVersion}, expected 1.0`);
    }

    // Check required fields
    if (!process.id || process.id.trim() === "") errors.push("Process ID is required");
    if (!process.name || process.name.trim() === "") errors.push("Process name is required");
    if (!process.startNodeId || process.startNodeId.trim() === "") errors.push("Start node ID is required");
    if (!Array.isArray(process.nodes) || process.nodes.length === 0) errors.push("At least one node is required");
    if (!Array.isArray(process.transitions)) errors.push("Transitions array is required");
    if (!Array.isArray(process.dataModel)) errors.push("Data model must be an array");

    // Early return if critical errors
    if (errors.length > 0 && (!process.nodes || !process.dataModel || !process.transitions)) {
      return { valid: false, errors };
    }

    // Collect node IDs
    const nodeIds = new Set(process.nodes?.map((n) => n.nodeId) || []);
    const dataFieldIds = new Set(process.dataModel?.map((f) => f.fieldId) || []);

    // Check for duplicate node IDs
    if (nodeIds.size !== process.nodes.length) {
      errors.push("Duplicate node IDs found");
    }

    // Check for duplicate data field IDs
    if (dataFieldIds.size !== process.dataModel.length) {
      errors.push("Duplicate data field IDs found");
    }

    // Check start node exists
    if (!nodeIds.has(process.startNodeId)) {
      errors.push(`Start node ${process.startNodeId} not found in nodes`);
    }

    // Check all transition node references
    const transitionNodeRefs = new Set<string>();
    for (const transition of process.transitions) {
      if (!nodeIds.has(transition.fromNodeId)) {
        errors.push(`Transition references non-existent fromNodeId: ${transition.fromNodeId}`);
      }
      if (!nodeIds.has(transition.toNodeId)) {
        errors.push(`Transition references non-existent toNodeId: ${transition.toNodeId}`);
      }
      transitionNodeRefs.add(transition.fromNodeId);
      transitionNodeRefs.add(transition.toNodeId);
    }

    // Check data-capture nodes reference existing fields
    if (process.nodes) {
      for (const node of process.nodes) {
        if (node.type === "data-capture") {
          const dcNode = node as any;
          for (const fieldId of dcNode.fieldIds || []) {
            if (!dataFieldIds.has(fieldId)) {
              errors.push(`Data-capture node ${node.nodeId} references non-existent field: ${fieldId}`);
            }
          }
        }
      }
    }

    // Check all transition conditions reference existing fields
    if (process.transitions) {
      for (const transition of process.transitions) {
        if (transition.condition?.expressions) {
          for (const expr of transition.condition.expressions) {
            if (!dataFieldIds.has(expr.fieldId)) {
              errors.push(`Transition ${transition.id} condition references non-existent field: ${expr.fieldId}`);
            }
          }
        }
      }
    }

    // Check for unreachable nodes (simple analysis)
    const reachable = new Set<string>();
    reachable.add(process.startNodeId);
    let changed = true;
    while (changed) {
      changed = false;
      if (process.transitions) {
        for (const transition of process.transitions) {
          if (reachable.has(transition.fromNodeId) && !reachable.has(transition.toNodeId)) {
            reachable.add(transition.toNodeId);
            changed = true;
          }
        }
      }
    }

    if (process.nodes) {
      for (const node of process.nodes) {
        if (!reachable.has(node.nodeId)) {
          errors.push(`Node ${node.nodeId} is unreachable from start node`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
