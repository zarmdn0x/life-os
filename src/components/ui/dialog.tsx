import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Drawer } from "vaul";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/useMediaQuery";

const ResponsiveDialogContext = React.createContext<{ isMobile: boolean }>({
  isMobile: false,
});

export function Dialog({
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Root>) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <ResponsiveDialogContext.Provider value={{ isMobile: true }}>
        <Drawer.Root shouldScaleBackground={false} {...props}>
          {children}
        </Drawer.Root>
      </ResponsiveDialogContext.Provider>
    );
  }

  return (
    <ResponsiveDialogContext.Provider value={{ isMobile: false }}>
      <DialogPrimitive.Root {...props}>{children}</DialogPrimitive.Root>
    </ResponsiveDialogContext.Provider>
  );
}

export function DialogTrigger(
  props: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Trigger>
) {
  const { isMobile } = React.useContext(ResponsiveDialogContext);
  if (isMobile) {
    return <Drawer.Trigger {...props} />;
  }
  return <DialogPrimitive.Trigger {...props} />;
}

export function DialogClose(
  props: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close>
) {
  const { isMobile } = React.useContext(ResponsiveDialogContext);
  if (isMobile) {
    return <Drawer.Close {...props} />;
  }
  return <DialogPrimitive.Close {...props} />;
}

export const DialogContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => {
  const { isMobile } = React.useContext(ResponsiveDialogContext);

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
            "liquid-glass fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-3xl border-x-0 border-b-0 px-5 pb-6 pt-3 focus:outline-none",
            className
          )}
          {...props}
        >
          <div className="mx-auto mb-3 h-1.5 w-10 shrink-0 rounded-full bg-[var(--handle-muted)]" />
          <div className="overflow-y-auto overscroll-contain space-y-3">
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
          "liquid-glass fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl p-5 focus:outline-none",
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label="Close"
          className="absolute right-3.5 top-3.5 rounded-xl p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus:outline-none cursor-pointer"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});
DialogContent.displayName = "DialogContent";

export function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col space-y-1 text-left", className)}
      {...props}
    />
  );
}

export const DialogTitle = React.forwardRef<
  HTMLHeadingElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => {
  const { isMobile } = React.useContext(ResponsiveDialogContext);
  if (isMobile) {
    return (
      <Drawer.Title
        ref={ref}
        className={cn(
          "text-sm font-semibold tracking-[-0.015em] text-[var(--text-primary)]",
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
        "text-sm font-semibold tracking-[-0.015em] text-[var(--text-primary)]",
        className
      )}
      {...props}
    />
  );
});
DialogTitle.displayName = "DialogTitle";

export const DialogDescription = React.forwardRef<
  HTMLParagraphElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => {
  const { isMobile } = React.useContext(ResponsiveDialogContext);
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
DialogDescription.displayName = "DialogDescription";
