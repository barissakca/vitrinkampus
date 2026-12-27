import { Resolver } from "node:dns/promises";

// An institutional subdomain may have different mail servers from the university root.
export async function acceptsMail(
  domain: string,
  lookup?: (domain: string) => Promise<{ exchange: string }[]>,
) {
  try {
    const resolver = new Resolver({ timeout: 2500, tries: 2 });
    const records = await (lookup
      ? lookup(domain)
      : resolver.resolveMx(domain));
    return records.some(
      (record) => !!record.exchange && record.exchange !== ".",
    );
  } catch {
    return false;
  }
}
