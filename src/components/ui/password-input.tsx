"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "cn";
import { Input } from "./input";

/**
 * Password field with an eye button that shows or hides what was typed.
 * The text is always LTR, so the button sits on the physical right in an RTL page.
 * The button's label says "كلمة السر", not "كلمة المرور", so it never matches the field's own label.
 */
export function PasswordInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type" | "dir">) {
  const [visible, setVisible] = React.useState(false);

  // Left routes stay mounted, so hide the password again when the page is left.
  React.useLayoutEffect(() => () => setVisible(false), []);

  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        dir="ltr"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cn(className, "pr-11 text-left")}
      />
      <button
        type="button"
        aria-label={visible ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
        disabled={props.disabled}
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
      >
        <Icon className="size-4.5" aria-hidden="true" />
      </button>
    </div>
  );
}
