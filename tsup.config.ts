import { sassPlugin } from "esbuild-sass-plugin";
import { defineConfig } from "tsup";

const external = [
  "react",
  "react-dom",
  "react/jsx-runtime",
  "antd",
  /^antd\//,
  "@virtuoso.dev/data-table",
  "@virtuoso.dev/data-table/styles.css",
];

export default defineConfig({
  entry: ["src/index.tsx"],
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  treeshake: true,
  external,
  esbuildPlugins: [sassPlugin({ type: "css-text" })],
  esbuildOptions(options) {
    options.jsx = "automatic";
  },
});
