import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Lock } from "lucide-react";
import { IOS_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface GlassSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface GlassSelectProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "onChange" | "value" | "defaultValue"
  > {
  value?: string;
  defaultValue?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onValueChange?: (value: string) => void;
  options?: GlassSelectOption[];
  placeholder?: string;
  children?: React.ReactNode;
  name?: string;
  required?: boolean;
}

function extractNodeText(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return "";
}

function parseOptions(
  children: React.ReactNode,
  explicitOptions?: GlassSelectOption[]
): GlassSelectOption[] {
  if (explicitOptions && explicitOptions.length > 0) {
    return explicitOptions;
  }
  const result: GlassSelectOption[] = [];
  const visit = (nodes: React.ReactNode) => {
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return;
      if (child.type === React.Fragment) {
        visit((child.props as { children?: React.ReactNode }).children);
        return;
      }
      if (child.type === "option") {
        const props = child.props as React.OptionHTMLAttributes<HTMLOptionElement>;
        const label = extractNodeText(props.children).trim();
        const rawValue =
          props.value !== undefined ? String(props.value) : label;
        result.push({
          value: rawValue,
          label: label || rawValue,
          disabled: Boolean(props.disabled),
        });
      }
    });
  };
  visit(children);
  return result;
}

export const GlassSelect = React.forwardRef<HTMLButtonElement, GlassSelectProps>(
  (
    {
      className,
      children,
      options: explicitOptions,
      value,
      defaultValue,
      onChange,
      onValueChange,
      placeholder = "Select...",
      disabled,
      name,
      id,
      type = "button",
      ...props
    },
    ref
  ) => {
    const parsedOptions = React.useMemo(
      () => parseOptions(children, explicitOptions),
      [children, explicitOptions]
    );

    const [internalValue, setInternalValue] = React.useState(
      () => defaultValue ?? parsedOptions[0]?.value ?? ""
    );
    const currentValue = value !== undefined ? String(value) : internalValue;
    const selectedOption = parsedOptions.find((o) => o.value === currentValue);

    const [open, setOpen] = React.useState(false);
    const [activeIndex, setActiveIndex] = React.useState(0);
    const [menuRect, setMenuRect] = React.useState<{
      top: number;
      left: number;
      width: number;
      openUp: boolean;
    }>({
      top: 0,
      left: 0,
      width: 180,
      openUp: false,
    });

    const triggerRef = React.useRef<HTMLButtonElement | null>(null);
    const menuRef = React.useRef<HTMLDivElement | null>(null);
    const listboxId = React.useId();

    const setMergedRef = React.useCallback(
      (node: HTMLButtonElement | null) => {
        triggerRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    const updatePosition = React.useCallback(() => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const estimatedMaxH = Math.min(256, parsedOptions.length * 36 + 16);
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const openUp = spaceBelow < estimatedMaxH && spaceAbove > spaceBelow;
      const width = Math.max(rect.width, 148);
      const left = Math.max(
        8,
        Math.min(rect.left, window.innerWidth - width - 8)
      );
      const top = openUp ? rect.top - 6 : rect.bottom + 6;
      setMenuRect({ top, left, width, openUp });
    }, [parsedOptions.length]);

    const openMenu = React.useCallback(() => {
      if (disabled || parsedOptions.length === 0) return;
      updatePosition();
      const selectedIdx = Math.max(
        0,
        parsedOptions.findIndex((o) => o.value === currentValue)
      );
      setActiveIndex(selectedIdx);
      setOpen(true);
    }, [currentValue, disabled, parsedOptions, updatePosition]);

    const closeMenu = React.useCallback(() => {
      setOpen(false);
    }, []);

    const selectValue = React.useCallback(
      (nextVal: string) => {
        if (value === undefined) {
          setInternalValue(nextVal);
        }
        if (onChange) {
          const syntheticEvent = {
            target: { value: nextVal, name: name ?? "" },
            currentTarget: { value: nextVal, name: name ?? "" },
          } as React.ChangeEvent<HTMLSelectElement>;
          onChange(syntheticEvent);
        }
        onValueChange?.(nextVal);
        setOpen(false);
        triggerRef.current?.focus();
      },
      [name, onChange, onValueChange, value]
    );

    // Reposition on viewport resize/scroll while open, and dismiss on outside pointerdown
    React.useEffect(() => {
      if (!open) return;
      updatePosition();

      const handleOutsidePointerDown = (e: PointerEvent) => {
        const target = e.target as Node | null;
        if (
          triggerRef.current?.contains(target) ||
          menuRef.current?.contains(target)
        ) {
          return;
        }
        setOpen(false);
      };

      const handleViewportChange = () => updatePosition();

      window.addEventListener("pointerdown", handleOutsidePointerDown, true);
      window.addEventListener("resize", handleViewportChange);
      window.addEventListener("scroll", handleViewportChange, true);
      return () => {
        window.removeEventListener("pointerdown", handleOutsidePointerDown, true);
        window.removeEventListener("resize", handleViewportChange);
        window.removeEventListener("scroll", handleViewportChange, true);
      };
    }, [open, updatePosition]);

    const handleTriggerKeyDown = (
      e: React.KeyboardEvent<HTMLButtonElement>
    ) => {
      if (disabled) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!open) {
          openMenu();
          return;
        }
        const dir = e.key === "ArrowDown" ? 1 : -1;
        setActiveIndex((prev) => {
          const len = parsedOptions.length;
          if (len === 0) return 0;
          for (let step = 1; step <= len; step++) {
            const candidate = (prev + dir * step + len) % len;
            if (!parsedOptions[candidate]?.disabled) {
              return candidate;
            }
          }
          return prev;
        });
      } else if (e.key === "Enter" || e.key === " ") {
        if (open) {
          e.preventDefault();
          const item = parsedOptions[activeIndex];
          if (item && !item.disabled) {
            selectValue(item.value);
          }
        }
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        e.stopPropagation();
        closeMenu();
      }
    };

    const portalMenu =
      typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <div
                  data-glass-select-portal="true"
                  style={{
                    position: "fixed",
                    top: menuRect.top,
                    left: menuRect.left,
                    width: menuRect.width,
                    transform: menuRect.openUp
                      ? "translateY(-100%)"
                      : undefined,
                    zIndex: 90,
                  }}
                  className="pointer-events-auto"
                >
                  <motion.div
                    ref={menuRef}
                    id={listboxId}
                    role="listbox"
                    initial={{
                      opacity: 0,
                      scale: 0.96,
                      y: menuRect.openUp ? 4 : -4,
                    }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{
                      opacity: 0,
                      scale: 0.96,
                      y: menuRect.openUp ? 4 : -4,
                    }}
                    transition={IOS_SPRING}
                    onWheel={(e) => e.stopPropagation()}
                    className="liquid-glass max-h-[240px] overflow-y-auto overscroll-contain rounded-2xl p-1.5 shadow-xl"
                  >
                    {parsedOptions.map((opt, idx) => {
                      const isSelected = opt.value === currentValue;
                      const isHighlighted = idx === activeIndex;
                      return (
                        <button
                          key={`${opt.value}-${idx}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          disabled={opt.disabled}
                          onPointerDown={(e) => e.preventDefault()}
                          onMouseEnter={() => {
                            if (!opt.disabled) setActiveIndex(idx);
                          }}
                          onClick={() => {
                            if (!opt.disabled) selectValue(opt.value);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors",
                            opt.disabled
                              ? "opacity-50 cursor-not-allowed text-[var(--text-muted)]"
                              : isSelected
                                ? "bg-[var(--accent-soft-bg)] font-semibold text-[var(--accent-soft-text)] cursor-pointer"
                                : isHighlighted
                                  ? "bg-[var(--bg-subtle)] text-[var(--text-primary)] cursor-pointer"
                                  : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {opt.label}
                          </span>
                          {opt.disabled ? (
                            <Lock className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                          ) : isSelected ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                          ) : null}
                        </button>
                      );
                    })}
                  </motion.div>
                </div>
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null;

    return (
      <>
        <button
          ref={setMergedRef}
          id={id}
          name={name}
          type={type}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listboxId : undefined}
          disabled={disabled}
          onClick={() => (open ? closeMenu() : openMenu())}
          onKeyDown={handleTriggerKeyDown}
          className={cn(
            "flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/35 focus-visible:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
            open && "border-[var(--accent)] ring-2 ring-[var(--accent)]/25",
            className
          )}
          {...props}
        >
          <span className="min-w-0 flex-1 truncate">
            {selectedOption?.label ?? placeholder}
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-200",
              open && "rotate-180 text-[var(--accent)]"
            )}
          />
        </button>
        {portalMenu}
      </>
    );
  }
);
GlassSelect.displayName = "GlassSelect";

export const Select = GlassSelect;
