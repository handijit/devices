import { fileURLToPath } from "node:url";

import { library } from "@handijitcom/config/vitest";
import { mergeConfig } from "vitest/config";

const fromRoot = (path: string): string =>
  fileURLToPath(new URL(path, import.meta.url));

// Testing Library's cleanup and act environment; browser projects only.
const DOM_SETUP = "./vitest.setup.dom.ts";

// Node and jsdom projects, 100 % coverage. The logic-free entry barrels and the type-only files
// are measured by the surface tests.
const preset = library({
  barrels: [
    "lib/index.ts",
    "lib/browser.ts",
    "lib/react.ts",
    "lib/types/**",
    "lib/browser/serial.type.ts",
  ],
});

// The preset's jsdom project also loads the DOM setup file.
const projects = preset.test?.projects?.map((project) =>
  typeof project === "object" &&
  "test" in project &&
  project.test?.name === "jsdom"
    ? mergeConfig(project, { test: { setupFiles: [DOM_SETUP] } })
    : project
);

export default mergeConfig(
  { ...preset, test: { ...preset.test, projects } },
  {
    resolve: {
      // The browser and react entries import the others by the package name, as consumers do.
      alias: [
        {
          find: /^@handijitcom\/devices$/,
          replacement: fromRoot("./lib/index.ts"),
        },
        {
          find: /^@handijitcom\/devices\/browser$/,
          replacement: fromRoot("./lib/browser.ts"),
        },
      ],
    },
  }
);
