import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Drawer } from "vaul";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/useMediaQuery";

const ResponsiveSheetContext = React.createContext<{ isMobile: boolean }>({
  isMobile: false,
});

export function Sheet({
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Root>) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <ResponsiveSheetContext.Provider value={{ isMobile: true }}>
        <Drawer.Root shouldScaleBackground={false} {...props}>
          {children}
        </Drawer.Root>
      </ResponsiveSheetContext.Provider>
    );
  }

  return (
    <ResponsiveSheetContext.Provider value={{ isMobile: false }}>
      <DialogPrimitive.Root {...props}>{children}</DialogPrimitive.Root>
    </ResponsiveSheetContext.Provider>
  );
}

export function SheetTrigger(
  props: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Trigger>
) {
  const { isMobile } = React.useContext(ResponsiveSheetContext);
  if (isMobile) {
    return <Drawer.Trigger {...props} />;
  }
  return <DialogPrimitive.Trigger {...props} />;
}

export function SheetClose(
  props: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close>
) {
  const { isMobile } = React.useContext(ResponsiveSheetContext);
  if (isMobile) {
    return <Drawer.Close {...props} />;
  }
  return <DialogPrimitive.Close {...props} />;
}

export const SheetContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => {
  const { isMobile } = React.useContext(ResponsiveSheetContext);

  if (isMobile) {
    return (
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-bg)] backdrop-blur-[2px]" />
        <Drawer.Content
          ref={ref}
          onInteractOutside={(e) => {
            if (
              (e.target as HTMLElement | null)?.closest?.(
                "[data-sonner-toaster], [data-glass-select-portal]"
              )
            ) {
              e.preventDefault();
            }
            props.onInteractOutside?.(e);
          }}
          className={cn(
            "liquid-glass fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-3xl border-x-0 border-b-0 pt-3 focus:outline-none",
            className
          )}
          {...props}
        >
          <div className="mx-auto mb-2 h-1.5 w-10 shrink-0 rounded-full bg-[var(--handle-muted)]" />
          <div className="flex-1 overflow-y-auto overscroll-contain">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    );
  }

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-bg)] backdrop-blur-[2px]" />
      <DialogPrimitive.Content
        ref={ref}
        onInteractOutside={(e) => {
          if (
            (e.target as HTMLElement | null)?.closest?.(
              "[data-sonner-toaster], [data-glass-select-portal]"
            )
          ) {
            e.preventDefault();
          }
          props.onInteractOutside?.(e);
        }}
        onPointerDownOutside={(e) => {
          if (
            (e.target as HTMLElement | null)?.closest?.(
              "[data-sonner-toaster], [data-glass-select-portal]"
            )
          ) {
            e.preventDefault();
          }
          props.onPointerDownOutside?.(e);
        }}
        className={cn(
          "liquid-glass fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-xl flex-col border-y-0 border-r-0 focus:outline-none",
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label="Close drawer"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});
SheetContent.displayName = "SheetContent";

export function SheetHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 border-b border-[var(--border-subtle)] px-5 py-4 pr-12",
        className
      )}
      {...props}
    />
  );
}

export const SheetTitle = React.forwardRef<
  HTMLHeadingElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => {
  const { isMobile } = React.useContext(ResponsiveSheetContext);
  if (isMobile) {
    return (
      <Drawer.Title
        ref={ref}
        className={cn(
          "text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)]",
          className
        )}
        {...props}
      />
    );
  }
  return (
    <DialogPrimitive.Title
      ref={ref}
      className={cn(
        "text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)]",
        className
      )}
      {...props}
    />
  );
});
SheetTitle.displayName = "SheetTitle";

export const SheetDescription = React.forwardRef<
  HTMLParagraphElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => {
  const { isMobile } = React.useContext(ResponsiveSheetContext);
  if (isMobile) {
    return (
      <Drawer.Description
        ref={ref}
        className={cn("text-xs leading-relaxed text-[var(--text-muted)]", className)}
        {...props}
      />
    );
  }
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={cn("text-xs leading-relaxed text-[var(--text-muted)]", className)}
      {...props}
    />
  );
});
SheetDescription.displayName = "SheetDescription";
