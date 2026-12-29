import type { Attachment } from 'svelte/attachments';

/** Calls `change` when the element enters or leaves the middle of the screen, so a scene plays only while it is seen. */
export const watch =
  (change: (visible: boolean) => void, threshold = 0.35): Attachment<HTMLElement> =>
  (node) => {
    const observer = new IntersectionObserver(([entry]) => change(entry.isIntersecting), { threshold });
    observer.observe(node);
    return () => observer.disconnect();
  };
