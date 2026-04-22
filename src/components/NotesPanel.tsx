import React, { useState } from "react";
import { Note } from "../types/execution";

interface NotesPanelProps {
  notes: Note[];
  currentNodeId: string;
}

const NotesPanel: React.FC<NotesPanelProps> = ({ notes, currentNodeId }) => {
  const [expanded, setExpanded] = useState(true);
  const [filterByNode, setFilterByNode] = useState<string | null>(null);

  const filteredNotes = filterByNode ? notes.filter((n) => n.nodeId === filterByNode) : notes;
  const sortedNotes = [...filteredNotes].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const currentNodeNotes = notes.filter((n) => n.nodeId === currentNodeId);

  return (
    <div className="p-4 bg-white rounded-lg border border-slate-200">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between mb-4"
      >
        <h3 className="text-sm font-semibold text-slate-900">
          Notes ({notes.length})
        </h3>
        <span className="text-slate-600">{expanded ? "−" : "+"}</span>
      </button>

      {expanded && (
        <div className="space-y-3">
          {currentNodeNotes.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs font-medium text-blue-700 mb-2">Current Step Notes</p>
              <div className="space-y-2">
                {currentNodeNotes.map((note) => (
                  <div key={note.id} className="text-xs text-blue-900 bg-white rounded p-2">
                    <p className="text-xs text-blue-600 mb-1">{formatDate(note.timestamp)}</p>
                    <p className="line-clamp-3">{note.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sortedNotes.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No notes yet. Add one to track context and decisions.</p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-slate-600 font-medium">All Notes</p>
              {sortedNotes.map((note) => (
                <div key={note.id} className="text-xs bg-slate-50 rounded p-2 border border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-600 font-medium">Step {note.stepNumber}</span>
                    <span className="text-slate-500">{formatDate(note.timestamp)}</span>
                  </div>
                  <p className="text-slate-700 line-clamp-2">{note.text}</p>
                  {note.currentDomain && (
                    <p className="text-slate-500 mt-1 text-xs">📍 {note.currentDomain}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotesPanel;
