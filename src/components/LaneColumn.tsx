import { Check, Pencil, Plus, X } from 'lucide-react';
import React, { useState } from 'react';
import { Lane, ProblemItem, StatusOption } from '../types/dashboard';
import { ProblemCard } from './ProblemCard';

interface LaneColumnProps {
  lane: Lane;
  problems: ProblemItem[];
  totalLaneProblems: number;
  statusesById: Map<string, StatusOption>;
  selectedProblemId: string | null;
  draggingProblemId: string | null;
  isDragOverLane: boolean;
  dropBeforeProblemId: string | null;
  selectedFilterTags: string[];
  onSelectProblem: (problemId: string) => void;
  onAddProblemInLane: (laneId: string) => void;
  onRenameLane: (laneId: string, newName: string) => void;
  onTagClick: (tag: string) => void;
  onDragStartCard: (e: React.DragEvent<HTMLDivElement>, problemId: string) => void;
  onDragEndCard: () => void;
  onDragOverLane: (e: React.DragEvent<HTMLElement>, laneId: string) => void;
  onDropInLane: (e: React.DragEvent<HTMLElement>, laneId: string) => void;
  onDragOverCard: (e: React.DragEvent<HTMLDivElement>, laneId: string, problemId: string) => void;
  onDropOnCard: (e: React.DragEvent<HTMLDivElement>, laneId: string, problemId: string) => void;
}

export const LaneColumn: React.FC<LaneColumnProps> = ({
  lane,
  problems,
  totalLaneProblems,
  statusesById,
  selectedProblemId,
  draggingProblemId,
  isDragOverLane,
  dropBeforeProblemId,
  selectedFilterTags,
  onSelectProblem,
  onAddProblemInLane,
  onRenameLane,
  onTagClick,
  onDragStartCard,
  onDragEndCard,
  onDragOverLane,
  onDropInLane,
  onDragOverCard,
  onDropOnCard,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(lane.name);

  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== lane.name) {
      onRenameLane(lane.id, trimmed);
    } else {
      setDraftName(lane.name);
    }
    setEditingName(false);
  };

  return (
    <section
      aria-label={`Lane: ${lane.name}`}
      onDragOver={(e) => onDragOverLane(e, lane.id)}
      onDrop={(e) => onDropInLane(e, lane.id)}
      className={`h-full flex flex-col w-[336px] min-w-[310px] shrink-0 rounded-xl border transition-colors ${
        isDragOverLane
          ? 'bg-[#E6F0EE]/85 border-[#1F5E5B]'
          : 'bg-[#ECEFF3] border-[#DFE3E9]'
      }`}
    >
      {/* Pinned Lane Header — always visible while cards scroll below */}
      <div className="shrink-0 px-3.5 py-3 border-b border-[#DFE3E9] flex items-center justify-between gap-2">
        {editingName ? (
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') {
                  setDraftName(lane.name);
                  setEditingName(false);
                }
              }}
              autoFocus
              className="flex-1 min-w-0 h-7 px-2 text-[13.5px] font-semibold bg-white border border-[#1F5E5B] rounded-md text-[#14181F] focus:outline-none"
            />
            <button
              type="button"
              onClick={commitRename}
              aria-label="Save lane name"
              className="p-1 text-[#1F5E5B] hover:bg-white rounded cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftName(lane.name);
                setEditingName(false);
              }}
              aria-label="Cancel rename"
              className="p-1 text-[#5B6472] hover:bg-white rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <h2
              onDoubleClick={() => {
                setDraftName(lane.name);
                setEditingName(true);
              }}
              title="Double-click to rename lane"
              className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#14181F] truncate cursor-text"
            >
              {lane.name}
            </h2>
            <span className="font-mono tabular-nums text-[12px] text-[#647082] shrink-0">
              {problems.length === totalLaneProblems
                ? problems.length
                : `${problems.length}/${totalLaneProblems}`}
            </span>
          </div>
        )}

        {!editingName && (
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraftName(lane.name);
                setEditingName(true);
              }}
              title="Rename lane"
              aria-label={`Rename ${lane.name}`}
              className="p-1.5 text-[#647082] hover:text-[#14181F] hover:bg-white/70 rounded-md transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAddProblemInLane(lane.id)}
              title={`Add topic to ${lane.name}`}
              aria-label={`Add topic to ${lane.name}`}
              className="p-1.5 text-[#647082] hover:text-[#1F5E5B] hover:bg-white/70 rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Independent Vertical Scroll Area inside the Lane */}
      <div className="flex-1 min-h-0 overflow-y-auto lane-scroll p-2.5 space-y-2.5">
        {problems.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-lg border border-dashed border-[#CFD6E0]">
            <p className="text-[12.5px] text-[#6B7482]">
              {totalLaneProblems > 0
                ? 'No topics match current filters.'
                : 'No topics in this lane yet.'}
            </p>
            <button
              type="button"
              onClick={() => onAddProblemInLane(lane.id)}
              className="mt-2.5 text-[12.5px] font-medium text-[#1F5E5B] hover:underline underline-offset-2 cursor-pointer"
            >
              Add a topic
            </button>
          </div>
        ) : (
          problems.map((problem) => (
            <ProblemCard
              key={problem.id}
              problem={problem}
              status={statusesById.get(problem.statusId)}
              isSelected={selectedProblemId === problem.id}
              isDragging={draggingProblemId === problem.id}
              isDropTargetBefore={
                isDragOverLane &&
                dropBeforeProblemId === problem.id &&
                draggingProblemId !== problem.id
              }
              selectedFilterTags={selectedFilterTags}
              onSelect={onSelectProblem}
              onTagClick={onTagClick}
              onDragStart={onDragStartCard}
              onDragEnd={onDragEndCard}
              onDragOverCard={(e, pid) => onDragOverCard(e, lane.id, pid)}
              onDropOnCard={(e, pid) => onDropOnCard(e, lane.id, pid)}
            />
          ))
        )}
      </div>
    </section>
  );
};
