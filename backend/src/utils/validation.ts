const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Returns true if the provided string is a valid RFC-4122-formatted UUID.
 */
export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}
