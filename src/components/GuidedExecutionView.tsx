import React, { useState } from "react";
import { WorkflowEngine } from "../engine/workflowEngine";
import { ExecutionState } from "../types/execution";
import { WorkflowNode } from "../types/workflow";

interface GuidedExecutionViewProps {
  engine: WorkflowEngine;
  executionState: ExecutionState;
  onAdvance: () => Promise<void>;
  onGoBack: () => Promise<void>;
  onCaptureData: (data: Record<string, any>) => Promise<void>;
  onMakeDecision: (choice: string) => Promise<void>;
  onAddNote: (text: string) => Promise<void>;
}

const GuidedExecutionView: React.FC<GuidedExecutionViewProps> = ({
  engine,
  executionState,
  onAdvance,
  onGoBack,
  onCaptureData,
  onMakeDecision,
  onAddNote,
}) => {
  const [loading, setLoading] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [formData, setFormData] = useState<Record<string, any>>({});

  const currentNode = engine.getCurrentNode();
  const progress = engine.getNodeProgress();

  // Validate form data for data-capture nodes
  const getFormValidationErrors = (): string[] => {
    if (currentNode.type !== "data-capture") return [];

    const errors: string[] = [];
    const dcNode = currentNode as any;

    for (const fieldId of dcNode.fieldIds || []) {
      const field = engine.getDataModel().find((f) => f.fieldId === fieldId);
      if (field && field.required && !dcNode.allowSkip) {
        if (formData[fieldId] === undefined || formData[fieldId] === "" || formData[fieldId] === null) {
          errors.push(`Required field "${field.label}" is not filled`);
        }
      }
    }

    return errors;
  };

  const validationErrors = getFormValidationErrors();
  const canAdvance = currentNode.type === "data-capture" ? validationErrors.length === 0 : true;

  const handleAdvance = async () => {
    setLoading(true);
    try {
      await onAdvance();
    } finally {
      setLoading(false);
    }
  };

  const handleGoBack = async () => {
    setLoading(true);
    try {
      await onGoBack();
    } finally {
      setLoading(false);
    }
  };

  const handleMakeDecision = async (choice: string) => {
    setLoading(true);
    try {
      await onMakeDecision(choice);
    } finally {
      setLoading(false);
    }
  };

  const handleFormChange = (fieldId: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleSubmitForm = async () => {
    await onCaptureData(formData);
    setFormData({});
    await handleAdvance();
  };

  const handleAddNote = async () => {
    if (noteText.trim()) {
      await onAddNote(noteText);
      setNoteText("");
    }
  };

  const progressPercent = Math.round(((progress.current - 1) / progress.total) * 100);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        {/* Header */}
        <div className="mb-6">
          <p className="text-sm text-slate-600 mb-2">
            Step {progress.current} of {progress.total} | {progressPercent}% Complete
          </p>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Node Type Badge */}
        <div className="mb-4">
          <span className="inline-block px-3 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
            {currentNode.type === "task"
              ? "Task"
              : currentNode.type === "data-capture"
                ? "Data Capture"
                : currentNode.type === "decision"
                  ? "Decision"
                  : currentNode.type === "approval"
                    ? "Approval"
                    : "Terminal"}
          </span>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold mb-3">{currentNode.title}</h2>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-slate-700 whitespace-pre-wrap">{currentNode.instructions}</p>
        </div>

        {/* Node-Specific Content */}
        <div className="mb-6 space-y-4">
          {currentNode.type === "task" && <div className="text-slate-600">Review the instructions above and click Next when ready to proceed.</div>}

          {currentNode.type === "approval" && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="font-medium text-amber-900 mb-2">Approval Required</p>
              <p className="text-sm text-amber-800">
                Role: <strong>{(currentNode as any).requiredRole}</strong>
              </p>
              {(currentNode as any).sla && (
                <p className="text-sm text-amber-800 mt-2">
                  SLA: {(currentNode as any).sla.minutesToApprove} minutes to approve
                </p>
              )}
            </div>
          )}

          {currentNode.type === "data-capture" && (
            <div className="space-y-4">
              {(currentNode as any).fieldIds.map((fieldId: string) => {
                const field = engine.getDataModel().find((f) => f.fieldId === fieldId);
                if (!field) return null;

                return (
                  <div key={fieldId}>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {field.label}
                      {field.required && !((currentNode as any).allowSkip) && (
                        <span className="text-red-500 ml-1">*</span>
                      )}
                    </label>
                    {field.description && (
                      <p className="text-xs text-slate-500 mb-2">{field.description}</p>
                    )}

                    {field.type === "text" || field.type === "email" ? (
                      <input
                        type={field.type === "email" ? "email" : "text"}
                        value={formData[fieldId] || ""}
                        onChange={(e) => handleFormChange(fieldId, e.target.value)}
                        placeholder={field.label}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : field.type === "number" ? (
                      <input
                        type="number"
                        value={formData[fieldId] || ""}
                        onChange={(e) => handleFormChange(fieldId, e.target.value)}
                        placeholder={field.label}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : field.type === "textarea" ? (
                      <textarea
                        value={formData[fieldId] || ""}
                        onChange={(e) => handleFormChange(fieldId, e.target.value)}
                        placeholder={field.label}
                        rows={3}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : field.type === "select" ? (
                      <select
                        value={formData[fieldId] || ""}
                        onChange={(e) => handleFormChange(fieldId, e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select {field.label}</option>
                        {field.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : field.type === "checkbox" ? (
                      <input
                        type="checkbox"
                        checked={formData[fieldId] || false}
                        onChange={(e) => handleFormChange(fieldId, e.target.checked)}
                        className="w-4 h-4 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500"
                      />
                    ) : field.type === "date" ? (
                      <input
                        type="date"
                        value={formData[fieldId] || ""}
                        onChange={(e) => handleFormChange(fieldId, e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}

          {currentNode.type === "decision" && (
            <div className="space-y-3">
              {engine.getNextTransitions().map((transition) => (
                <button
                  key={transition.id}
                  onClick={() => handleMakeDecision(transition.label || transition.toNodeId)}
                  disabled={loading}
                  className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-medium rounded-lg transition"
                >
                  {transition.label || `Go to ${engine.getNodeById(transition.toNodeId).title}`}
                </button>
              ))}
            </div>
          )}

          {currentNode.type === "terminal" && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="font-medium text-green-900 mb-2">Process Complete</p>
              <p className="text-sm text-green-800">{(currentNode as any).summary}</p>
            </div>
          )}
        </div>

        {validationErrors.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-sm font-medium text-red-700 mb-2">Validation Errors:</p>
            <ul className="text-sm text-red-600 space-y-1">
              {validationErrors.map((error, idx) => (
                <li key={idx}>• {error}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={handleGoBack}
            disabled={loading || executionState.completedNodeIds.length === 0}
            className="px-4 py-2 border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg font-medium transition"
          >
            ← Back
          </button>

          {currentNode.type === "decision" ? (
            <div className="text-xs text-slate-600 py-2">Select one of the options above</div>
          ) : currentNode.type === "data-capture" ? (
            <button
              onClick={handleSubmitForm}
              disabled={loading || !canAdvance}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white rounded-lg font-medium transition"
            >
              Submit & Next →
            </button>
          ) : (
            <button
              onClick={handleAdvance}
              disabled={loading || executionState.isCompleted}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white rounded-lg font-medium transition"
            >
              Next →
            </button>
          )}
        </div>

        {/* Notes Section */}
        <div className="border-t border-slate-200 pt-6">
          <div className="mb-3">
            <label className="block text-sm font-medium text-slate-700 mb-2">Add Note</label>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add contextual notes about this step..."
              rows={2}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleAddNote}
              disabled={!noteText.trim()}
              className="mt-2 px-3 py-1 text-sm bg-slate-600 hover:bg-slate-700 disabled:opacity-50 text-white rounded transition"
            >
              + Add Note
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuidedExecutionView;
