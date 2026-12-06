import { useEffect, useState } from "react";
import { useLifeOS } from "@/context/LifeOSContext";
import { TaskTag } from "@/types/life-os";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const TASK_TAGS: TaskTag[] = ["Priority", "Sprint", "Low-Energy"];

export function QuickAddTaskModal() {
  const { data, quickAddTaskOpen, setQuickAddTaskOpen, addTask } = useLifeOS();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(
    () => data.categories[0]?.name ?? "Digital Products"
  );
  const [time, setTime] = useState("");
  const [tag, setTag] = useState<TaskTag>("Priority");

  useEffect(() => {
    if (!quickAddTaskOpen) return;
    setTag(data.lowEnergyMode ? "Low-Energy" : "Priority");
  }, [quickAddTaskOpen, data.lowEnergyMode]);

  const effectiveTag: TaskTag = data.lowEnergyMode ? "Low-Energy" : tag;

  const effectiveCategory = data.categories.some((c) => c.name === category)
    ? category
    : (data.categories[0]?.name ?? "General");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      category: effectiveCategory,
      time: time.trim() || undefined,
      tag: effectiveTag,
    });
    setTitle("");
    setTime("");
    setQuickAddTaskOpen(false);
  };

  return (
    <Dialog open={quickAddTaskOpen} onOpenChange={setQuickAddTaskOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Task</DialogTitle>
          <DialogDescription>Add a task for today.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-[var(--text-secondary)]">
              Task Title
            </label>
            <Input
              autoFocus
              required
              placeholder="e.g. Polish Gumroad product preview"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <Select
                value={effectiveCategory}
                onChange={(e) => setCategory(e.target.value)}
              >
                {data.categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Tag
              </label>
              <Select
                aria-label="Task tag"
                value={effectiveTag}
                onChange={(e) => {
                  const chosen = e.target.value as TaskTag;
                  if (data.lowEnergyMode && chosen !== "Low-Energy") return;
                  setTag(chosen);
                }}
              >
                {TASK_TAGS.map((t) => (
                  <option
                    key={t}
                    value={t}
                    disabled={data.lowEnergyMode && t !== "Low-Energy"}
                  >
                    {t}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Time (optional)
              </label>
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setQuickAddTaskOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Task
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
