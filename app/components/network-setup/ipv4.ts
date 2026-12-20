export function ipv4(value: string) {
  const parts = value.trim().split(".");
  if (
    parts.length !== 4 ||
    parts.some((part) => !/^(0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255)
  )
    return null;
  return parts.reduce((sum, part) => sum * 256 + Number(part), 0);
}
