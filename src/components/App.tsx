import React, { useState, useEffect } from "react";
import { WorkflowProcess } from "../types/workflow";
import { ExecutionState } from "../types/execution";
import { ChromeStorageManager } from "../storage/chromeStorage";
import { WorkflowEngine } from "../engine/workflowEngine";
import ProcessLibrary from "./ProcessLibrary";
import GuidedExecutionView from "./GuidedExecutionView";
import WorkflowView from "./WorkflowView";
import NotesPanel from "./NotesPanel";

type AppView = "library" | "execution";

interface AppState {
  currentView: AppView;
  currentProcess: WorkflowProcess | null;
  executionState: ExecutionState | null;
  engine: WorkflowEngine | null;
  error: string | null;
}

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>({
    currentView: "library",
    currentProcess: null,
    executionState: null,
    engine: null,
    error: null,
  });

  useEffect(() => {
    loadInitialState();
  }, []);

  const loadInitialState = async () => {
    try {
      // Check if there's an active execution
      const library = await ChromeStorageManager.getLibraryIndex();
      if (library.processes.length === 0) {
        setAppState((s) => ({ ...s, currentView: "library" }));
      }
    } catch (error) {
      console.error("Failed to load initial state:", error);
      setAppState((s) => ({ ...s, error: "Failed to load processes" }));
    }
  };

  const handleLoadProcess = async (processId: string) => {
    try {
      const process = await ChromeStorageManager.getProcess(processId);
      if (!process) {
        setAppState((s) => ({ ...s, error: "Process not found" }));
        return;
      }

      // Check if there's an existing execution
      let executionState = await ChromeStorageManager.getExecutionState(processId);
      const engine = new WorkflowEngine(process, executionState);

      if (!executionState) {
        executionState = engine.getState();
        await ChromeStorageManager.saveExecutionState(executionState);
      }

      setAppState((s) => ({
        ...s,
        currentView: "execution",
        currentProcess: process,
        executionState,
        engine,
        error: null,
      }));
    } catch (error) {
      console.error("Failed to load process:", error);
      setAppState((s) => ({ ...s, error: "Failed to load process" }));
    }
  };

  const handleSaveState = async (newState: ExecutionState) => {
    try {
      await ChromeStorageManager.saveExecutionState(newState);
      setAppState((s) => ({ ...s, executionState: newState }));
    } catch (error) {
      console.error("Failed to save state:", error);
    }
  };

  const handleAdvance = async () => {
    if (!appState.engine || !appState.executionState) return;

    try {
      appState.engine.advance();
      const newState = appState.engine.getState();
      await handleSaveState(newState);
    } catch (error) {
      setAppState((s) => ({ ...s, error: error instanceof Error ? error.message : "Failed to advance" }));
    }
  };

  const handleCaptureData = async (data: Record<string, any>) => {
    if (!appState.engine || !appState.executionState) return;

    try {
      appState.engine.captureData(data);
      const newState = appState.engine.getState();
      await handleSaveState(newState);
    } catch (error) {
      console.error("Failed to capture data:", error);
    }
  };

  const handleAddNote = async (text: string) => {
    if (!appState.engine || !appState.executionState) return;

    try {
      const currentUrl = window.location.href;
      appState.engine.addNote(text, currentUrl);
      const newState = appState.engine.getState();
      await handleSaveState(newState);
    } catch (error) {
      console.error("Failed to add note:", error);
    }
  };

  const handleGoBack = async () => {
    if (!appState.engine || !appState.executionState) return;

    try {
      appState.engine.goBack();
      const newState = appState.engine.getState();
      await handleSaveState(newState);
    } catch (error) {
      console.error("Failed to go back:", error);
    }
  };

  const handleExitExecution = async () => {
    setAppState((s) => ({
      ...s,
      currentView: "library",
      currentProcess: null,
      executionState: null,
      engine: null,
    }));
  };

  const handleMakeDemoDecision = async (selectedChoice: string) => {
    if (!appState.engine || !appState.executionState) return;

    try {
      // For demo purposes, we can capture a choice as data
      const currentNode = appState.engine.getCurrentNode();
      if (currentNode.type === "decision") {
        appState.engine.captureData({ [`decision_${currentNode.nodeId}`]: selectedChoice });
        const newState = appState.engine.getState();
        await handleSaveState(newState);
      }
      await handleAdvance();
    } catch (error) {
      console.error("Failed to make decision:", error);
    }
  };

  return (
    <div className="h-screen w-full bg-slate-50 flex flex-col">
      {appState.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {appState.error}
        </div>
      )}

      {appState.currentView === "library" ? (
        <ProcessLibrary onLoadProcess={handleLoadProcess} />
      ) : (
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between">
            <h1 className="text-lg font-semibold">{appState.currentProcess?.name}</h1>
            <button
              onClick={handleExitExecution}
              className="text-sm px-3 py-1 bg-slate-200 hover:bg-slate-300 rounded"
            >
              Back to Library
            </button>
          </div>

          <div className="flex-1 overflow-hidden flex gap-4 p-4">
            <div className="flex-1 overflow-auto">
              {appState.engine && appState.executionState && (
                <GuidedExecutionView
                  engine={appState.engine}
                  executionState={appState.executionState}
                  onAdvance={handleAdvance}
                  onGoBack={handleGoBack}
                  onCaptureData={handleCaptureData}
                  onMakeDecision={handleMakeDemoDecision}
                  onAddNote={handleAddNote}
                />
              )}
            </div>

            <div className="w-80 overflow-auto border-l border-slate-200">
              <div className="mb-4">
                {appState.engine && (
                  <WorkflowView
                    engine={appState.engine}
                    currentNodeId={appState.executionState?.currentNodeId || ""}
                    completedNodeIds={appState.executionState?.completedNodeIds || []}
                  />
                )}
              </div>

              <div>
                {appState.executionState && (
                  <NotesPanel
                    notes={appState.executionState.notes}
                    currentNodeId={appState.executionState.currentNodeId}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
