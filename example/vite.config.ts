import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { compileString } from "sass";
import { defineConfig, type Plugin } from "vite";

const scssFile = fileURLToPath(new URL("../src/style/virtual-table.scss", import.meta.url));
const virtualId = "\0ru-vt-style.js";

const scssTextPlugin = (): Plugin => ({
  name: "ru-vt-scss-text",
  enforce: "pre",
  resolveId(source) {
    if (source.endsWith("virtual-table.scss")) return virtualId;
    return null;
  },
  load(id) {
    if (id !== virtualId) return null;
    this.addWatchFile(scssFile);
    const result = compileString(readFileSync(scssFile, "utf8"), { syntax: "scss" });
    return `export default ${JSON.stringify(result.css)};`;
  },
});

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [scssTextPlugin(), react()],
  server: {
    port: 5173,
    open: false,
  },
});
