import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const patches = [
  {
    name: 'getPageDict circular reference',
    from: `        if (visitedNodes.has(currentNode)) {
          throw new FormatError("Pages tree contains circular reference.");
        }`,
    to: `        if (visitedNodes.has(currentNode)) {
          continue;
        }`,
  },
  {
    name: 'getPageDict non-Dict kid reference',
    from: `      if (!(currentNode instanceof Dict)) {
        throw new FormatError("Page dictionary kid reference points to wrong type of object.");
      }`,
    to: `      if (!(currentNode instanceof Dict)) {
        continue;
      }`,
  },
  {
    name: 'getPageDict non-array Kids',
    from: `        throw new FormatError("Page dictionary kids object is not an array.");`,
    to: `        continue;`,
  },
  {
    name: 'getAllPageDicts non-array Kids',
    from: `        addPageError(new FormatError("Page dictionary kids object is not an array."));
        break;`,
    to: `        queue.pop();
        continue;`,
  },
  {
    name: 'getAllPageDicts circular reference',
    from: `        if (visitedNodes.has(kidObj)) {
          addPageError(new FormatError("Pages tree contains circular reference."));
          break;
        }`,
    to: `        if (visitedNodes.has(kidObj)) {
          queueItem.posInKids++;
          continue;
        }`,
  },
  {
    name: 'getAllPageDicts non-Dict kid reference',
    from: `      if (!(obj instanceof Dict)) {
        addPageError(new FormatError("Page dictionary kid reference points to wrong type of object."));
        break;
      }`,
    to: `      if (!(obj instanceof Dict)) {
        queueItem.posInKids++;
        continue;
      }`,
  },
  {
    name: 'getAllPageDicts XRef recovery fallback',
    from: `      queueItem.posInKids++;
    }
    return map;
  }
  async getPageIndex(pageRef) {`,
    to: `      queueItem.posInKids++;
    }
    if (map.size === 0) {
      const size = Math.min(Number(xref.trailer?.get("Size")) || 0, 5000);
      for (let num = 1; num < size; num++) {
        const ref = Ref.get(num, 0);
        try {
          const candidate = await xref.fetchAsync(ref);
          if (!(candidate instanceof Dict)) {
            continue;
          }
          let type = candidate.getRaw("Type");
          if (type instanceof Ref) {
            type = await xref.fetchAsync(type);
          }
          if (isName(type, "Page")) {
            addPageDict(candidate, ref);
          }
        } catch {}
      }
    }
    return map;
  }
  async getPageIndex(pageRef) {`,
  },
];

const pdfWorkerResiliencePlugin = {
  name: 'pdf-worker-resilience',
  setup(buildApi) {
    buildApi.onLoad({ filter: /pdfjs-dist[\\/]legacy[\\/]build[\\/]pdf\.worker\.mjs$/ }, async (args) => {
      let source = await readFile(args.path, 'utf8');
      for (const patch of patches) {
        if (!source.includes(patch.from)) {
          throw new Error(`PDF.js worker patch target not found: ${patch.name}`);
        }
        source = source.replace(patch.from, patch.to);
      }
      return { contents: source, loader: 'js' };
    });
  },
};

const base = new URL('../', import.meta.url);
const bundle = await build({
  absWorkingDir: fileURLToPath(base),
  entryPoints: ['scripts/pdf-runtime.mjs'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['safari16', 'chrome110'],
  minify: true,
  write: false,
  legalComments: 'inline',
  plugins: [pdfWorkerResiliencePlugin],
});
await mkdir(new URL('src/generated/', base), { recursive: true });
await writeFile(new URL('src/generated/pdf-runtime.ts', base), 'export default ' + JSON.stringify(bundle.outputFiles[0].text) + ';\n');
