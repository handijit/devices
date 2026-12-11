import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library registers its cleanup and act environment only when test globals exist; the
// tests import the Vitest API explicitly, so both are set here.
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanup();
});
