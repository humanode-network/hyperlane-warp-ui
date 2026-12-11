// A Turbopack loader (next.config.js): a file's text as its module's default export, so that an
// SVG imported with ?inline is its markup, for a component to draw inline. Turbopack's own
// `type: 'raw'` gives such an import no export at all in Next 16.2.
module.exports = function textModuleLoader(source) {
  return `export default ${JSON.stringify(String(source))};`;
};
