import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import rehypeSanitize from 'rehype-sanitize';
import rehypeShiki from '@shikijs/rehype';

//import frontmatter parser
import { parseFrontmatter } from './frontmatter';

// Markdown → HTML con evidenziazione e HTML inline
export async function markdownToHtml(markdown: string, shikiTheme = 'vitesse-dark') {
  // extact frontmatter
  const { data: frontmatter, content } = parseFrontmatter(markdown);

  const file = await unified()
    .use(remarkParse)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSanitize)
    .use(rehypeShiki, { theme: shikiTheme })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(content);

  const html = String(file);

  return {
    html,
    frontmatter
  };
}
