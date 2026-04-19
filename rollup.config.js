import resolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
import copy from "rollup-plugin-copy";

export default {
  input: "src/awqaat-card.js",
  output: {
    file: "dist/awqaat-card.js",
    format: "es",
  },
  plugins: [
    resolve(),
    terser(),
    copy({
      targets: [{ src: "src/awqaat-card-editor.js", dest: "dist" }],
    }),
  ],
};
