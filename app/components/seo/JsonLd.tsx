// Renders schema.org structured data. "<" is escaped so text from the
// database can never close the script tag (per the Next.js JSON-LD guide).
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
