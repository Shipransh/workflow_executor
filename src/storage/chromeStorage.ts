import { WorkflowProcess } from "../types/workflow";
import { ExecutionState, ProcessLibraryIndex, ProcessLibraryEntry } from "../types/execution";

export class ChromeStorageManager {
  static async saveProcess(process: WorkflowProcess): Promise<void> {
    const key = `process:${process.id}`;
    await chrome.storage.local.set({ [key]: process });

    // Update library index
    const index = await this.getLibraryIndex();
    const existingEntry = index.processes.find((p) => p.processId === process.id);

    if (existingEntry) {
      Object.assign(existingEntry, {
        name: process.name,
        version: process.version,
        status: process.status,
        tags: process.tags,
      });
    } else {
      index.processes.push({
        processId: process.id,
        name: process.name,
        version: process.version,
        status: process.status,
        ownerTeam: process.ownerTeam,
        createdAt: process.createdAt,
        tags: process.tags,
      });
    }

    index.lastUpdated = new Date().toISOString();
    await chrome.storage.local.set({ "process-library": index });
  }

  static async getProcess(processId: string): Promise<WorkflowProcess | null> {
    const key = `process:${processId}`;
    const result = await chrome.storage.local.get(key);
    return result[key] || null;
  }

  static async deleteProcess(processId: string): Promise<void> {
    const key = `process:${processId}`;
    await chrome.storage.local.remove(key);

    const index = await this.getLibraryIndex();
    index.processes = index.processes.filter((p) => p.processId !== processId);
    index.lastUpdated = new Date().toISOString();
    await chrome.storage.local.set({ "process-library": index });

    // Also delete execution state if exists
    await this.deleteExecutionState(processId);
  }

  static async getLibraryIndex(): Promise<ProcessLibraryIndex> {
    const result = await chrome.storage.local.get("process-library");
    return (
      result["process-library"] || {
        processes: [],
        lastUpdated: new Date().toISOString(),
      }
    );
  }

  static async getAllProcesses(): Promise<WorkflowProcess[]> {
    const index = await this.getLibraryIndex();
    const processes: WorkflowProcess[] = [];

    for (const entry of index.processes) {
      const process = await this.getProcess(entry.processId);
      if (process) {
        processes.push(process);
      }
    }

    return processes;
  }

  static async saveExecutionState(state: ExecutionState): Promise<void> {
    const key = `execution:${state.processId}`;
    await chrome.storage.local.set({ [key]: state });
  }

  static async getExecutionState(processId: string): Promise<ExecutionState | null> {
    const key = `execution:${processId}`;
    const result = await chrome.storage.local.get(key);
    return result[key] || null;
  }

  static async deleteExecutionState(processId: string): Promise<void> {
    const key = `execution:${processId}`;
    await chrome.storage.local.remove(key);
  }

  static async saveNote(processId: string, note: any): Promise<void> {
    const key = `notes:${processId}`;
    const result = await chrome.storage.local.get(key);
    const notes = result[key] || [];
    notes.push(note);
    await chrome.storage.local.set({ [key]: notes });
  }

  static async getNotes(processId: string): Promise<any[]> {
    const key = `notes:${processId}`;
    const result = await chrome.storage.local.get(key);
    return result[key] || [];
  }

  static async clearAll(): Promise<void> {
    await chrome.storage.local.clear();
  }
}
