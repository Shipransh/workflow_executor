export interface ExecutionState {
  processId: string;
  processName: string;
  processVersion: string;
  currentNodeId: string;
  completedNodeIds: string[];
  capturedData: Record<string, any>;
  startedAt: string;
  lastActivityAt: string;
  notes: Note[];
  nodeVisitCount: Record<string, number>;
  isCompleted: boolean;
}

export interface Note {
  id: string;
  nodeId: string;
  stepNumber: number;
  timestamp: string;
  text: string;
  currentUrl?: string;
  currentDomain?: string;
}

export interface ProcessLibraryIndex {
  processes: ProcessLibraryEntry[];
  lastUpdated: string;
}

export interface ProcessLibraryEntry {
  processId: string;
  name: string;
  version: string;
  status: "draft" | "published" | "deprecated";
  ownerTeam: string;
  createdAt: string;
  tags: string[];
}
