import resolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";

export default [
  {
    input: "src/awqaat-card.js",
    output: { file: "dist/awqaat-card.js", format: "es" },
    plugins: [resolve(), terser()],
  },
  {
    input: "src/awqaat-card-dual.js",
    output: { file: "dist/awqaat-card-dual.js", format: "es" },
    plugins: [resolve(), terser()],
  },
];
