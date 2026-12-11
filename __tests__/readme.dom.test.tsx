// The README's examples, as written there with the program's own functions stood in for: a README
// example that does not run is a bug.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
  createKeyboardRelayTurnstile,
  listenForScans,
  openCallerId,
  openSerialLines,
  requestSerialPort,
  writeSerial,
} from "../lib/browser";
import type { SerialPortLike } from "../lib/browser";
import {
  createDumpDetector,
  createRelay,
  describeScan,
  findingText,
  findingTone,
  mergeDevicesTexts,
  normalizeScannerSettings,
  parseRelayCommand,
  parseScaleReading,
  readPlateFromText,
  toMicrometres,
} from "../lib/index";
import {
  useEntryMethod,
  useGlobalScan,
  useMeasurementInput,
  useScannerTest,
} from "../lib/react";
import { mount, type } from "./support/keyboard";
import { fakePort, settle } from "./support/serial";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("README", () => {
  test("quick start", async () => {
    // The program's own.
    type Product = { id: number };
    const storedSettings = { scanner: { maxInterKeyMs: 40, outsideField: 1 } };
    const products = new Map([["KRT-001", { id: 7 }]]);
    const findProductByCode = async (code: string) =>
      products.get(code) ?? null;
    const notify = vi.fn();
    const openProduct = vi.fn();
    let isOpen = false;
    const isDialogOpen = (): boolean => isOpen;
    const currentScreenScansItself = (): boolean => false;
    const codes: [string, string][] = [];

    // Settings › Devices, as the program stores them (unknown fields are ignored).
    const settings = normalizeScannerSettings(storedSettings.scanner);

    const ScanToOpen = (): null => {
      useGlobalScan<Product>({
        settings,
        lookup: (code) => findProductByCode(code), // Promise<Product | null>
        onFound: (product, { code, isRepaired }) => {
          if (isRepaired) notify(`Klavye düzeni düzeltilerek okundu: ${code}`);
          openProduct(product.id);
        },
        onNotFound: (scan) => notify(`${scan.code} barkodlu ürün yok`),
        // Behind an open dialog nothing happens; a screen with its own scan field takes its
        // scans itself.
        isBlocked: () => isDialogOpen() || currentScreenScansItself(),
      });
      return null;
    };

    const ScanBar = ({
      onCode,
    }: {
      onCode: (code: string, method: "scanned" | "typed") => void;
    }) => {
      const timeline = useEntryMethod({
        maxInterKeyMs: settings.maxInterKeyMs,
      });
      return (
        <input
          data-scan-field
          aria-label="scan bar"
          onKeyDown={(event) => {
            timeline.key(event);
            if (event.key !== "Enter") return;
            const text = event.currentTarget.value;
            onCode(text.trim(), timeline.finish(text, event.timeStamp));
            event.currentTarget.value = "";
          }}
          onChange={(event) => {
            if (event.currentTarget.value === "") timeline.reset();
          }}
        />
      );
    };

    render(
      <>
        <ScanToOpen />
        <ScanBar onCode={(code, method) => codes.push([code, method])} />
      </>
    );

    // A US scanner on a Turkish Q computer, outside any field.
    await act(async () => {
      type(document.body, "KRT*001", { start: 1000 });
      await vi.runAllTimersAsync();
    });
    expect(notify).toHaveBeenCalledWith(
      "Klavye düzeni düzeltilerek okundu: KRT-001"
    );
    expect(openProduct).toHaveBeenCalledWith(7);

    await act(async () => {
      type(document.body, "XYZ-999", { start: 2000 });
      await vi.runAllTimersAsync();
    });
    expect(notify).toHaveBeenLastCalledWith("XYZ-999 barkodlu ürün yok");

    isOpen = true;
    await act(async () => {
      type(document.body, "KRT-001", { start: 3000 });
      await vi.runAllTimersAsync();
    });
    expect(openProduct).toHaveBeenCalledTimes(1);

    // The scan bar: a scanner's burst, then a person's typing.
    const bar = screen.getByLabelText("scan bar") as HTMLInputElement;
    bar.value = "KRT-001";
    type(bar, "KRT-001", { start: 4000 });
    bar.value = "ab";
    type(bar, "ab", { start: 5000, gap: 300 });
    expect(codes).toEqual([
      ["KRT-001", "scanned"],
      ["ab", "typed"],
    ]);
    // A scan into the scan bar never reaches the global scan.
    expect(openProduct).toHaveBeenCalledTimes(1);
    fireEvent.change(bar, { target: { value: "" } });
  });

  test("a scanner test screen", () => {
    // The program's own component.
    const Alert = ({
      tone,
      children,
    }: {
      tone: string;
      children: ReactNode;
    }) => <p data-tone={tone}>{children}</p>;

    const ScannerTest = ({ maxInterKeyMs }: { maxInterKeyMs: number }) => {
      const [isArmed, setArmed] = useState(false);
      const [expected, setExpected] = useState("");
      const { last, findings } = useScannerTest({
        isArmed,
        expected,
        maxInterKeyMs,
      });
      const facts = last === null ? null : describeScan(last);
      return (
        <>
          <div
            role="button"
            tabIndex={0}
            onFocus={() => setArmed(true)}
            onBlur={() => setArmed(false)}
          >
            {isArmed ? "Okutun…" : "Okutmak için önce buraya tıklayın"}
          </div>
          <input
            value={expected}
            onChange={(event) => setExpected(event.target.value)}
          />
          {facts && (
            <p>
              {facts.code} · {facts.speed} · {facts.suffix}
            </p>
          )}
          {findings.map((finding) => (
            <Alert key={finding.kind} tone={findingTone(finding)}>
              {findingText(finding)}
            </Alert>
          ))}
        </>
      );
    };

    render(<ScannerTest maxInterKeyMs={35} />);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "KRT-001" },
    });
    const area = screen.getByRole("button");
    act(() => {
      area.focus();
    });
    expect(area.textContent).toBe("Okutun…");
    act(() => {
      type(area, "KRT*001", { start: 1000 });
    });
    expect(screen.getByText(/“KRT\*001”/).textContent).toBe(
      "“KRT*001” · ortalama 5 ms, en uzun 5 ms · Enter"
    );
    expect(
      document.querySelector('[data-tone="warning"]')?.textContent
    ).toContain("Doğrusu “KRT-001”");
  });

  test("a scale on a serial port", async () => {
    vi.useRealTimers();
    const device = fakePort();
    vi.stubGlobal("navigator", {
      serial: {
        requestPort: async () => device.port,
        getPorts: async () => [],
      },
    });
    const showWeight = vi.fn();
    const showProblem = vi.fn();

    const port = await requestSerialPort();
    if (port !== null) {
      const connection = await openSerialLines(port, {
        open: { baudRate: 9600, dataBits: 8, parity: "none", stopBits: 1 },
        onLine: (line) => {
          const reading = parseScaleReading(line);
          if (reading?.kind === "weight" && reading.stability === "stable")
            showWeight(reading.grams);
        },
        onError: (error) =>
          showProblem(error instanceof Error ? error.message : String(error)),
      });
      device.stream().send("US,GS,+0001.100kg\r\nST,GS,+0001.234kg\r\n");
      await settle();
      await connection.close();
    }
    expect(showWeight.mock.calls).toEqual([[1234]]);
    expect(showProblem).not.toHaveBeenCalled();
  });

  test("a caller ID modem", async () => {
    vi.useRealTimers();
    const device = fakePort();
    vi.stubGlobal("navigator", {
      serial: {
        requestPort: async () => device.port,
        getPorts: async () => [],
      },
    });
    // The program's own (a stand-in for @handijitcom/tr's normalizePhone).
    const normalizePhone = (number: string): string =>
      `+90${number.slice(-10)}`;
    const showProblem = vi.fn();
    const openNumberSearch = vi.fn();
    const openCallerCard = vi.fn();
    const logDeviceProblem = vi.fn();

    const port = await requestSerialPort();
    if (port !== null) {
      const connection = await openCallerId(port, {
        open: { baudRate: 9600 },
        onCall: (event) => {
          if (event.kind === "error")
            return showProblem("Arayan numara okunamadı");
          if (event.number === null) return openNumberSearch(); // withheld or not sent
          openCallerCard(normalizePhone(event.number));
        },
        onError: (error) => logDeviceProblem(error),
      });
      device
        .stream()
        .send(
          "RING\r\nNMBR = 05321234567\r\nRING\r\nNMBR = P\r\nRING\r\nERRM = ICLID_202\r\n"
        );
      await settle();
      await connection.close();
    }
    expect(device.written).toEqual(["AT+VCID=1\r"]);
    expect(openCallerCard).toHaveBeenCalledWith("+905321234567");
    expect(openNumberSearch).toHaveBeenCalledTimes(1);
    expect(showProblem).toHaveBeenCalledWith("Arayan numara okunamadı");
    expect(logDeviceProblem).not.toHaveBeenCalled();
  });

  test("a memory scanner's dump", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const addLine = vi.fn();
    const openDumpReview = vi.fn();

    const dump = createDumpDetector(); // gap ≤ 250 ms, at least 3 scans
    let timer: ReturnType<typeof setTimeout> | undefined;
    const handle = (events: ReturnType<typeof dump.flush>): void => {
      for (const event of events) {
        if (event.kind === "live") addLine(event.code);
        else openDumpReview(event.scans.map((scan) => scan.code));
      }
    };
    const stop = listenForScans({
      suffix: "enter", // the scan's time is when its Enter came
      onScan: (scan) => {
        handle(
          dump.push({
            code: scan.code,
            at: performance.now(),
            durationMs: scan.durationMs,
          })
        );
        clearTimeout(timer);
        timer = setTimeout(() => handle(dump.flush(performance.now())), 260);
      },
    });

    const div = mount("div");
    type(div, "A001", { start: 1000 });
    type(div, "A002", { start: 1100 });
    type(div, "A003", { start: 1200 });
    vi.advanceTimersByTime(260);
    expect(openDumpReview).toHaveBeenCalledWith(["A001", "A002", "A003"]);
    expect(addLine).not.toHaveBeenCalled();
    stop();
  });

  test("an instrument into the selected field", () => {
    type PanelId = "hood" | "roof";
    const saveThickness = vi.fn();
    const notify = vi.fn();
    let selectedPanel: PanelId | null = "hood";

    const Diagram = () => {
      useMeasurementInput<PanelId>({
        select: () => selectedPanel, // null: nothing picked
        defaultUnit: "um",
        onMeasurement: (panel, reading) =>
          saveThickness(panel, toMicrometres(reading)),
        onUnrouted: () => notify("Önce ölçülecek parçayı seçin"),
      });
      return null;
    };

    render(<Diagram />);
    const div = mount("div");
    act(() => {
      type(div, "95", { start: 1000 });
    });
    selectedPanel = null;
    act(() => {
      type(div, "0,1mm", { start: 2000 });
    });
    expect(saveThickness).toHaveBeenCalledWith("hood", 95);
    expect(notify).toHaveBeenCalledWith("Önce ölçülecek parçayı seçin");
  });

  test("a relay and the fallback turnstile", async () => {
    const relayDevice = fakePort();
    const relayPort: SerialPortLike = relayDevice.port;
    const profile = {
      onHex: "A0 01 01 A2",
      offHex: "A0 01 00 A1",
      pulseMs: 500,
    };
    const decide = ({ code }: { kind: string; code: string }) => ({
      open: code === "00123456",
      direction: "in" as const,
    });

    // The profile's commands were checked with parseRelayCommand when the installer saved them.
    const relay = createRelay({
      send: (bytes) => writeSerial(relayPort, bytes),
      on: parseRelayCommand(profile.onHex) as Uint8Array,
      off: parseRelayCommand(profile.offHex), // null: the board releases by itself
      pulseMs: profile.pulseMs,
    });
    const gate = createKeyboardRelayTurnstile({ relay, kind: "card" });
    const controller = new AbortController();
    const loop = (async () => {
      for (;;) {
        const read = await gate.waitForRead({ signal: controller.signal }); // okuma_bekle
        // The program's decision chain: who may pass, and which way.
        const decision = decide({ kind: read.kind, code: read.code });
        if (decision.open)
          await gate.openGate({ direction: decision.direction }); // kapi_ac
      }
    })();

    const div = mount("div");
    type(div, "99999999", { start: 1000 });
    type(div, "00123456", { start: 2000 });
    await vi.advanceTimersByTimeAsync(500);
    // The refused card opened nothing; the known one pulsed the relay: on, 500 ms, off.
    expect(relayDevice.writtenBytes).toEqual([
      [0xa0, 0x01, 0x01, 0xa2],
      [0xa0, 0x01, 0x00, 0xa1],
    ]);
    controller.abort("closed");
    await expect(loop).rejects.toBe("closed");
    await expect(gate.readPasses()).resolves.toEqual([]); // gecisleri_oku
    gate.close();
  });

  test("a plate camera's file", () => {
    const TURKISH_PLATE = /^(0[1-9]|[1-7]\d|8[01])[A-Z]{1,3}\d{2,5}$/;
    const plate = readPlateFromText("20261114_083015_34ABC123_lane1.jpg", {
      isPlate: (key) => TURKISH_PLATE.test(key),
    }); // "34ABC123"
    expect(plate).toBe("34ABC123");
  });

  test("texts", () => {
    const texts = mergeDevicesTexts({
      findings: { match: "The scanner is set up right." },
      serial: { disconnected: "The device was unplugged." },
    });
    expect(findingText({ kind: "match" }, texts)).toBe(
      "The scanner is set up right."
    );
    expect(texts.serial.disconnected).toBe("The device was unplugged.");
  });
});
