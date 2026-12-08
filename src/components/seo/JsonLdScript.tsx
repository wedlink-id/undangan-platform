import { serializeJsonLd, type JsonLd } from '@/lib/seo/jsonld';

/**
 * Menyisipkan structured data JSON-LD (docs/14 §7). Kontennya dibangun di
 * server dari data nyata, dan di-escape supaya tidak bisa memutus tag script.
 */
export function JsonLdScript({ data, id }: { data: JsonLd; id?: string }) {
  return (
    <script
      type="application/ld+json"
      id={id}
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
