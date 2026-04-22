import React from "react";
import { WorkflowEngine } from "../engine/workflowEngine";

interface WorkflowViewProps {
  engine: WorkflowEngine;
  currentNodeId: string;
  completedNodeIds: string[];
}

const WorkflowView: React.FC<WorkflowViewProps> = ({ engine, currentNodeId, completedNodeIds }) => {
  const nodes = engine.getAllNodes();
  const getNodeIcon = (type: string) => {
    switch (type) {
      case "task":
        return "✓";
      case "data-capture":
        return "📝";
      case "decision":
        return "⬥";
      case "approval":
        return "👤";
      case "terminal":
        return "🏁";
      default:
        return "○";
    }
  };

  const getNodeColor = (nodeId: string) => {
    if (completedNodeIds.includes(nodeId)) {
      return "text-green-600";
    }
    if (nodeId === currentNodeId) {
      return "text-blue-600";
    }
    return "text-slate-400";
  };

  const getNodeBgColor = (nodeId: string) => {
    if (nodeId === currentNodeId) {
      return "bg-blue-50 border-blue-200";
    }
    return "bg-slate-50 border-slate-200";
  };

  return (
    <div className="p-4 bg-white rounded-lg border border-slate-200">
      <h3 className="text-sm font-semibold text-slate-900 mb-4">Workflow Overview</h3>

      <div className="space-y-2">
        {nodes.map((node, index) => (
          <div
            key={node.nodeId}
            className={`p-3 rounded border transition ${getNodeBgColor(node.nodeId)}`}
          >
            <div className="flex items-start gap-3">
              <div className={`text-xl flex-shrink-0 ${getNodeColor(node.nodeId)}`}>
                {getNodeIcon(node.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-slate-600">
                  Step {index + 1}: {node.type.toUpperCase()}
                </div>
                <div className={`text-sm font-medium ${getNodeColor(node.nodeId)}`}>
                  {node.title}
                </div>
              </div>
              {completedNodeIds.includes(node.nodeId) && (
                <div className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">
                  Done
                </div>
              )}
              {node.nodeId === currentNodeId && (
                <div className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">
                  Current
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200">
        <div className="text-xs text-slate-600">
          <p>
            <span className="font-medium">{completedNodeIds.length}</span> completed
          </p>
          <p>
            <span className="font-medium">{nodes.length - completedNodeIds.length}</span> remaining
          </p>
        </div>
      </div>
    </div>
  );
};

export default WorkflowView;
