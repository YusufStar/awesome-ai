import { ViewTransition } from "react";

// A template is re-created on every navigation, so each page leaves with the exit
// animation and arrives with the enter animation (see "Page change" in globals.css).
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
