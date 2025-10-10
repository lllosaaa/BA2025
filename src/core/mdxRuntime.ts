// src/core/mdxRuntime.ts
import * as React from 'react';
import { compile, run } from '@mdx-js/mdx';
import * as jsxRuntime from 'react/jsx-runtime';
import { MDXProvider } from '@mdx-js/react';
import { renderToString } from 'react-dom/server';

/**
 * Compila una singola sezione MDX in HTML string, senza usare data: URL o eval.
 * - CSP-friendly (no 'unsafe-eval', no 'data:' script)
 * - Esegue in-memory via `run()` con il runtime JSX passato.
 */
export async function mdxSectionToHtml(
  mdxCode: string,
  components: Record<string, React.ComponentType<any>> = {}
): Promise<string> {
  const compiled = await compile(mdxCode, {
    jsx: true,
    development: false,
    providerImportSource: '@mdx-js/react',
  });

  // `run` valuta il modulo MDX compilato usando il runtime React
  const mod = await run(compiled, {
    Fragment: jsxRuntime.Fragment,
    jsx: jsxRuntime.jsx,
    jsxs: jsxRuntime.jsxs,
    // fornisce i componenti MDX (MyBox, ecc.)
    useMDXComponents: () => components,
  });

  const Element = (mod as any).default as React.ComponentType<any>;
  const tree = React.createElement(
    MDXProvider,
    { components },
    React.createElement(Element)
  );

  // Renderizza in stringa HTML (server-side) — nessun accesso al DOM
  return renderToString(tree);
}
