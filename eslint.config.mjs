import { library } from "@handijitcom/config/eslint";

// Section 21 layering: the pure entry stands alone (no DOM, no Node, no React); the browser
// entry reaches it only by the package's published name; the react entry reaches both the same
// way, so a page holds one scanner claim count and one DeviceError class whichever entries it
// imports.
const CORE_FILES = [
  "lib/index.ts",
  "lib/constants/**",
  "lib/core/**",
  "lib/helpers/**",
  "lib/modules/**",
  "lib/types/**",
];

// The hooks live in plain .ts files, and the tests render them.
const REACT_FILES = ["lib/react/**/*.ts", "__tests__/**/*.{ts,tsx}"];

export default [
  ...library({
    rootDir: import.meta.dirname,
    react: REACT_FILES,
    layers: {
      core: {
        files: CORE_FILES,
        environment: "shared",
        zod: "forbid",
        restrict: [
          {
            group: [
              "**/browser",
              "**/browser/**",
              "**/react",
              "@handijitcom/*",
            ],
            message:
              "The pure entry stands alone: it must not import the browser or react entries.",
          },
        ],
      },
      browser: {
        environment: "renderer",
        restrict: [
          {
            regex: "^react(-dom)?(/.*)?$",
            message:
              "The browser entry carries no React; hooks go to the react entry.",
          },
          {
            group: ["../*", "@handijitcom/devices/*"],
            message:
              "The browser entry reaches the pure entry only through @handijitcom/devices.",
          },
        ],
      },
      react: {
        environment: "renderer",
        restrict: [
          {
            group: ["../*", "@handijitcom/devices/react"],
            message:
              "The react entry reaches the others only through @handijitcom/devices and @handijitcom/devices/browser.",
          },
        ],
      },
    },
  }),
  {
    // Test harnesses capture what a hook returned from inside components; the React Compiler
    // rules guard library code, not that.
    files: ["__tests__/**"],
    rules: {
      "react-hooks/globals": "off",
      "react-hooks/immutability": "off",
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
    },
  },
];
