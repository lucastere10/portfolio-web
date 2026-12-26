import type { ReactNode } from "react";

function ChatLink({ href, children }: { href: string; children: ReactNode }) {
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      className="link break-words"
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  );
}

/** Name of a page of the site, to show instead of its path. */
type NameOf = (path: string) => string | undefined;

/** Inline: **bold**, *italic*, [text](url), bare https:// and /site paths */
function renderInline(
  text: string,
  keyPrefix: string,
  nameOf: NameOf,
): ReactNode[] {
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<>\]]+|\/(?:en\/)?(?:contact|about|work|projects|labs)(?:\/[^\s)\].,;:!?]*)?)/g;
  const parts = text.split(pattern);

  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (!part) return null;

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key}>
          {renderInline(part.slice(2, -2), `${key}b`, nameOf)}
        </strong>
      );
    }
    if (
      ((part.startsWith("*") && part.endsWith("*")) ||
        (part.startsWith("_") && part.endsWith("_"))) &&
      part.length > 2 &&
      !part.startsWith("**")
    ) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }

    const mdLink = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (mdLink) {
      return (
        <ChatLink key={key} href={mdLink[2]}>
          {mdLink[1].replaceAll("**", "")}
        </ChatLink>
      );
    }

    if (/^https?:\/\//i.test(part)) {
      return (
        <ChatLink key={key} href={part}>
          {part}
        </ChatLink>
      );
    }

    if (
      /^\/(?:en\/)?(?:contact|about|work|projects|labs)(?:\/[^\s)\].,;!?]*)?$/.test(
        part,
      )
    ) {
      return (
        <ChatLink key={key} href={part}>
          {nameOf(part.replace(/^\/en\//, "/")) ?? part}
        </ChatLink>
      );
    }

    return <span key={key}>{part}</span>;
  });
}

/** Small, safe subset of markdown: the agent replies with bold, lists and links. */
export function MessageContent({
  content,
  nameOf,
}: {
  content: string;
  nameOf: NameOf;
}) {
  const lines = content.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let blockKey = 0;

  function flushList() {
    if (listItems.length === 0) return;
    const items = listItems;
    listItems = [];
    blocks.push(
      <ul key={`ul-${blockKey++}`} className="my-2 list-disc space-y-1 pl-5">
        {items.map((item, i) => (
          <li key={i}>{renderInline(item, `li-${blockKey}-${i}`, nameOf)}</li>
        ))}
      </ul>,
    );
  }

  const BULLET = /^\s*[-*]\s+(.+)$/;
  for (const [i, line] of lines.entries()) {
    const bullet = line.match(BULLET);
    if (bullet) {
      listItems.push(bullet[1]);
      continue;
    }
    flushList();
    if (line.trim() === "") {
      /* A list has its own space around it. */
      const besideList = [lines[i - 1], lines[i + 1]].some(
        (near) => near !== undefined && BULLET.test(near),
      );
      if (besideList) continue;
      blocks.push(<div key={`br-${blockKey++}`} className="h-3" />);
      continue;
    }
    blocks.push(
      <p key={`p-${blockKey++}`}>
        {renderInline(line, `p-${blockKey}`, nameOf)}
      </p>,
    );
  }
  flushList();

  return <div>{blocks}</div>;
}
