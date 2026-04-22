import React, { useState, useEffect } from "react";
import { WorkflowProcess } from "../types/workflow";
import { ProcessLibraryEntry } from "../types/execution";
import { ChromeStorageManager } from "../storage/chromeStorage";
import { WorkflowValidator } from "../engine/validator";

interface ProcessLibraryProps {
  onLoadProcess: (processId: string) => Promise<void>;
}

const ProcessLibrary: React.FC<ProcessLibraryProps> = ({ onLoadProcess }) => {
  const [processes, setProcesses] = useState<ProcessLibraryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadProcesses();
  }, []);

  const loadProcesses = async () => {
    try {
      setLoading(true);
      const index = await ChromeStorageManager.getLibraryIndex();
      setProcesses(index.processes);
      setError(null);
    } catch (err) {
      setError("Failed to load processes");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setUploadError(null);
      setUploadSuccess(null);

      const text = await file.text();
      const parsed = JSON.parse(text);

      // Handle both single process and array of processes
      const processes = Array.isArray(parsed) ? parsed : [parsed];

      if (processes.length === 0) {
        setUploadError("No processes found in file");
        return;
      }

      let successCount = 0;
      const errors: string[] = [];

      // Validate and save each process
      for (const process of processes) {
        const validation = WorkflowValidator.validate(process);
        if (!validation.valid) {
          errors.push(`${process.name || "Unknown"}: ${validation.errors.join(", ")}`);
          continue;
        }

        try {
          await ChromeStorageManager.saveProcess(process);
          successCount++;
        } catch (saveErr) {
          errors.push(`${process.name}: Failed to save`);
        }
      }

      if (successCount > 0) {
        setUploadSuccess(
          `Successfully uploaded ${successCount} process${successCount !== 1 ? "es" : ""}!`
        );
        setShowUpload(false);
        setTimeout(() => {
          loadProcesses();
        }, 500);
      }

      if (errors.length > 0) {
        setUploadError("Some processes failed:\n" + errors.join("\n"));
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? `Upload failed: ${err.message}` : "Failed to upload process"
      );
    }

    event.target.value = "";
  };

  const handleDeleteProcess = async (processId: string) => {
    if (!confirm("Are you sure you want to delete this process?")) return;

    try {
      await ChromeStorageManager.deleteProcess(processId);
      setProcesses((prev) => prev.filter((p) => p.processId !== processId));
    } catch (err) {
      setError("Failed to delete process");
      console.error(err);
    }
  };

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Process Library</h1>
          <p className="text-slate-600">
            Select a process to execute, or upload a new one
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {uploadSuccess && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
            {uploadSuccess}
          </div>
        )}

        <div className="mb-6">
          {!showUpload ? (
            <button
              onClick={() => setShowUpload(true)}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
            >
              + Upload New Process
            </button>
          ) : (
            <div className="bg-white rounded-lg border border-slate-200 p-6 mb-6">
              <h2 className="text-lg font-semibold mb-4">Upload Process JSON</h2>

              {uploadError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm whitespace-pre-wrap">
                  {uploadError}
                </div>
              )}

              <div className="mb-4 p-4 bg-slate-50 border-2 border-dashed border-slate-300 rounded-lg text-center">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-input"
                />
                <label htmlFor="file-input" className="cursor-pointer block">
                  <p className="text-slate-600 mb-2">Click to select a JSON file</p>
                  <p className="text-xs text-slate-500">or drag and drop</p>
                </label>
              </div>

              <button
                onClick={() => setShowUpload(false)}
                className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg font-medium"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Process List */}
        {loading ? (
          <div className="text-center py-8 text-slate-600">Loading processes...</div>
        ) : processes.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-slate-200">
            <p className="text-slate-600 mb-4">No processes loaded yet.</p>
            <p className="text-slate-500 text-sm">Upload a process JSON file to get started.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {processes.map((process) => (
              <div
                key={process.processId}
                className="bg-white rounded-lg border border-slate-200 p-6 hover:shadow-md transition"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-slate-900">{process.name}</h3>
                    <p className="text-sm text-slate-600 mt-1">
                      v{process.version} | {process.status === "published" ? "Published" : "Draft"} | Owner: {process.ownerTeam}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 text-xs font-medium rounded-full ${
                      process.status === "published"
                        ? "bg-green-100 text-green-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {process.status}
                  </span>
                </div>

                {process.tags.length > 0 && (
                  <div className="flex gap-2 mb-4 flex-wrap">
                    {process.tags.map((tag) => (
                      <span key={tag} className="px-2 py-1 text-xs bg-slate-100 text-slate-700 rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-sm text-slate-600 mb-4">
                  Created: {new Date(process.createdAt).toLocaleDateString()}
                </p>

                <div className="flex gap-3">
                  <button
                    onClick={() => onLoadProcess(process.processId)}
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
                  >
                    Load & Execute
                  </button>
                  <button
                    onClick={() => handleDeleteProcess(process.processId)}
                    className="px-4 py-2 border border-red-300 hover:bg-red-50 text-red-600 font-medium rounded-lg transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProcessLibrary;
