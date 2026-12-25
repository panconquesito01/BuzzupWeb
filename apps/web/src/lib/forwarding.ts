/**
 * Tells the API which visitor sent a request. The API believes it only with the
 * shared key. Which incoming header is reliable depends on the hosting provider,
 * so without BUZZUP_CLIENT_IP_HEADER no address is claimed.
 */
export function forwardVisitor(incoming: Headers, outgoing: Headers) {
  outgoing.delete("x-buzzup-client-ip");
  outgoing.delete("x-buzzup-proxy-key");
  const key = process.env.API_PROXY_KEY;
  if (!key) return;
  outgoing.set("x-buzzup-proxy-key", key);
  const name = process.env.BUZZUP_CLIENT_IP_HEADER;
  // The nearest proxy appends its value last; earlier ones can be invented.
  const value = name && incoming.get(name)?.split(",").at(-1)?.trim();
  if (!value) return;
  const address =
    /^\[([0-9a-f:.]+)\](?::\d+)?$/i.exec(value)?.[1] ??
    /^(\d+\.\d+\.\d+\.\d+):\d+$/.exec(value)?.[1] ??
    value;
  if (/^[0-9a-f:.]{2,45}$/i.test(address))
    outgoing.set("x-buzzup-client-ip", address);
}
