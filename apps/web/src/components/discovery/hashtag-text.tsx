import Link from "@/components/navigation/localized-link";
export function HashtagText({ body }: { body: string }) {
  const pattern =
    /(?<![\p{L}\p{M}\p{N}_])#([\p{L}\p{N}_][\p{L}\p{M}\p{N}_]{0,49})(?![\p{L}\p{M}\p{N}_])/gu;
  const result: React.ReactNode[] = [];
  let start = 0;
  for (const match of body.matchAll(pattern)) {
    result.push(body.slice(start, match.index));
    result.push(
      <Link
        className="hashtag-link"
        key={match.index}
        href={`/?query=${encodeURIComponent("#" + match[1].normalize("NFKC").toLowerCase())}`}
      >
        {match[0]}
      </Link>,
    );
    start = match.index + match[0].length;
  }
  result.push(body.slice(start));
  return <>{result}</>;
}
