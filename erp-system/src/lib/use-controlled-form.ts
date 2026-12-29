"use client";

import { startTransition, type FormEvent } from "react";

/**
 * Submit handler for forms whose fields are all React-controlled.
 *
 * React 19 resets a form after its `action` runs. For controlled checkboxes
 * and selects that reset can desync the screen from React state (a box shows
 * unticked while state still has it ticked). Submitting through this handler
 * instead of `action={...}` skips the automatic reset; the state stays the
 * single source of truth, so the user's input survives a server error.
 */
export function submitWithoutReset(formAction: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };
}
