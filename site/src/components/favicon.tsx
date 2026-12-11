"use client";

import { useState } from "react";

// Tool icon: the owner's avatar for GitHub repos, the site favicon otherwise,
// and the first letter when neither loads. Colour comes from --hue on a parent.
export function Favicon({
  host,
  github,
  name,
  size = "md",
}: {
  host: string;
  github: string | null;
  name: string;
  size?: "md" | "lg";
}) {
  const src = github
    ? `https://github.com/${github.split("/")[0]}.png?size=${size === "lg" ? 96 : 40}`
    : `https://icons.duckduckgo.com/ip3/${host}.ico`;
  const [failed, setFailed] = useState(!host);
  const lg = size === "lg";
  return (
    <span
      className={`hue-chip relative grid shrink-0 place-items-center overflow-hidden border border-line font-semibold ${
        lg ? "size-16 rounded-2xl text-2xl" : "size-9 rounded-lg text-sm"
      }`}
      aria-hidden="true"
    >
      {failed ? (
        name.charAt(0).toUpperCase()
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={lg ? 36 : 20}
          height={lg ? 36 : 20}
          loading="lazy"
          decoding="async"
          className={github ? "size-full object-cover" : lg ? "size-9" : "size-5"}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
