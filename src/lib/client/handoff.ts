let pending: { slug: string; files: File[] } | null = null;

export const setHandoff = (slug: string, files: File[]) => { pending = { slug, files }; };

/** Returns files dropped on the home page, once, for the tool that was picked. */
export function takeHandoff() {
  if (!pending || !window.location.pathname.endsWith("/" + pending.slug)) return [];
  const { files } = pending;
  pending = null;
  return files;
}
