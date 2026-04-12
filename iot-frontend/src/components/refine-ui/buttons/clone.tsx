"use client";
import { Button } from "@/components/ui/button";
import { type BaseKey, useCloneButton } from "@refinedev/core";
import { Copy } from "lucide-react";
import React from "react";
type CloneButtonProps = {
    resource?: string;
    recordItemId?: BaseKey;
    accessControl?: {
        enabled?: boolean;
        hideIfUnauthorized?: boolean;
    };
    meta?: Record<string, unknown>;
} & React.ComponentProps<typeof Button>;
export const CloneButton = React.forwardRef<React.ComponentRef<typeof Button>, CloneButtonProps>(({ resource, recordItemId, accessControl, meta, children, onClick, ...rest }, ref) => {
    const { hidden, disabled, LinkComponent, to, label } = useCloneButton({
        accessControl,
        resource,
        id: recordItemId,
        meta,
    });
    const isDisabled = disabled || rest.disabled;
    const isHidden = hidden || rest.hidden;
    if (isHidden)
        return null;
    return (<Button {...rest} ref={ref} disabled={isDisabled} asChild>
        <LinkComponent to={to} replace={false} onClick={(e: React.PointerEvent<HTMLButtonElement>) => {
            if (isDisabled) {
                e.preventDefault();
                return;
            }
            if (onClick) {
                e.preventDefault();
                onClick(e);
            }
        }}>
          {children ?? (<div className="flex items-center gap-2 font-semibold">
              <Copy className="h-4 w-4"/>
              <span>{label}</span>
            </div>)}
        </LinkComponent>
      </Button>);
});
CloneButton.displayName = "CloneButton";
