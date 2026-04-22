import * as cheerio from 'cheerio';
import type { CheerioAPI } from 'cheerio';

export function parseDOM(html: string): CheerioAPI {
  const $ = cheerio.load(html, {
    xml: false,
  });

  return $;
}
