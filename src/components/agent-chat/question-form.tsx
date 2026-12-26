"use client";

import { useState, type CSSProperties, type Ref } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const MAX_LENGTH = 500;

/** The question field. The label lives with the caller, tied by `id`. */
export function QuestionForm({
  id,
  onAsk,
  busy = false,
  placeholder,
  formRef,
  inputRef,
  className,
  style,
}: {
  id: string;
  onAsk: (question: string) => void;
  busy?: boolean;
  placeholder: string;
  formRef?: Ref<HTMLFormElement>;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
  style?: CSSProperties;
}) {
  const t = useTranslations("agent");
  const [value, setValue] = useState("");
  const canSend = value.trim().length > 0 && !busy;

  return (
    <form
      ref={formRef}
      className={cn(
        "flex h-16 items-center rounded-full border-[0.1875rem] border-foreground bg-background p-1.5 pl-5 focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-ring sm:pl-6",
        className,
      )}
      style={style}
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSend) return;
        onAsk(value);
        setValue("");
        /* The keyboard of a phone would cover the answer. */
        if (window.matchMedia("(pointer: coarse)").matches) {
          (document.activeElement as HTMLElement | null)?.blur();
        }
      }}
    >
      <input
        id={id}
        ref={inputRef}
        type="text"
        value={value}
        maxLength={MAX_LENGTH}
        autoComplete="off"
        enterKeyHint="send"
        placeholder={placeholder}
        onChange={(event) => setValue(event.target.value)}
        className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground placeholder:opacity-100"
      />
      <button
        type="submit"
        aria-disabled={!canSend}
        className="btn btn-primary h-full rounded-full px-5 sm:px-6"
      >
        {t("send")}
      </button>
    </form>
  );
}
