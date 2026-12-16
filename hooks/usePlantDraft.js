import { useState } from "react";

// Drafts are scoped to the AddPlant route so back navigation can retain edits.
const drafts = new Map();

export default function usePlantDraft(route) {
  const flowKey = route?.params?.flowKey || route?.key;
  const initial = route?.params?.plantDraft || {};
  const [draft, setDraft] = useState(() => drafts.get(flowKey) || initial);

  const read = () => drafts.get(flowKey) || draft;
  const update = (changes) => {
    const next = { ...read(), ...changes };
    if (flowKey) drafts.set(flowKey, next);
    setDraft(next);
    return next;
  };
  const clear = () => { if (flowKey) drafts.delete(flowKey); };

  return { draft, read, update, clear, flowKey };
}
