export function getImageUrl(relativePath: string): string {
  const trimmed = relativePath.replace(/^\/+/, "");
  return `/assets/${trimmed}`;
}

