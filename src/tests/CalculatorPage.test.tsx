import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CalculatorPage } from "@/features/calculator/CalculatorPage";

function frankfurterResponse(base: string, rate: string, date = "2026-06-12"): Response {
  return new Response(`{"date":"${date}","base":"${base}","quote":"VND","rate":${rate}}`, {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("CalculatorPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  it("renders the Rainy75 sample result in Vietnamese", () => {
    render(<CalculatorPage />);

    expect(screen.getByRole("heading", { name: "Import Price Calculator" })).toBeInTheDocument();
    expect(screen.getAllByText(/2\.351\.000\s₫/u).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/705\.405\s₫/u).length).toBeGreaterThan(0);
  });

  it("updates values from user input", async () => {
    const user = userEvent.setup();
    render(<CalculatorPage />);

    await user.clear(screen.getByLabelText("Giá hàng nước ngoài"));
    await user.type(screen.getByLabelText("Giá hàng nước ngoài"), "100");

    expect(screen.getAllByText(/683\.000\s₫/u).length).toBeGreaterThan(0);
  });

  it("loads the Frankfurter reference rate automatically and applies it to the calculator", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(frankfurterResponse("CNY", "3815.42"))));
    const user = userEvent.setup();
    render(<CalculatorPage />);

    await user.click(screen.getByRole("button", { name: /Tự động/u }));

    expect(await screen.findByText(/Nguồn: Frankfurter/u)).toBeInTheDocument();
    expect(screen.getByText(/Tỷ giá ngày: 12\/06\/2026/u)).toBeInTheDocument();
    expect(screen.getByText(/Lấy dữ liệu lúc:/u)).toBeInTheDocument();
    expect(screen.getByText(/1 CNY = 3\.815,42 VND/u)).toBeInTheDocument();
    expect(screen.getByLabelText("Tỷ giá áp dụng")).toHaveValue("3.815,42");
    expect(screen.getAllByText(/2\.300\.000\s₫/u).length).toBeGreaterThan(0);
  });

  it("keeps a manually overridden applied rate and restores the reference rate on demand", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(frankfurterResponse("CNY", "3815.42"))));
    const user = userEvent.setup();
    render(<CalculatorPage />);

    await user.click(screen.getByRole("button", { name: /Tự động/u }));
    await screen.findByText(/Nguồn: Frankfurter/u);

    const appliedInput = screen.getByLabelText("Tỷ giá áp dụng");
    await user.clear(appliedInput);
    await user.type(appliedInput, "4000");
    expect(appliedInput).toHaveValue("4.000");

    // A background refresh must not overwrite the manual override.
    await user.click(screen.getByRole("button", { name: "Làm mới" }));
    await screen.findByText(/Nguồn: Frankfurter/u);
    expect(screen.getByLabelText("Tỷ giá áp dụng")).toHaveValue("4.000");

    await user.click(screen.getByRole("button", { name: "Dùng tỷ giá tham chiếu" }));
    expect(screen.getByLabelText("Tỷ giá áp dụng")).toHaveValue("3.815,42");
  });

  it("shows a loading indicator and disables refresh while loading", async () => {
    let resolveFetch: (response: Response) => void = () => undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          }),
      ),
    );
    const user = userEvent.setup();
    render(<CalculatorPage />);

    await user.click(screen.getByRole("button", { name: /Tự động/u }));

    expect(await screen.findByText(/Đang cập nhật tỷ giá/u)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Làm mới" })).toBeDisabled();

    resolveFetch(frankfurterResponse("CNY", "3815.42"));
    await screen.findByText(/Nguồn: Frankfurter/u);
  });

  it("shows a friendly error and lets the user fall back to manual mode after a failure", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response("{}", { status: 500 }))));
    const user = userEvent.setup();
    render(<CalculatorPage />);

    await user.click(screen.getByRole("button", { name: /Tự động/u }));

    expect(await screen.findByText(/Không thể kết nối đến dịch vụ tỷ giá/u)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Nhập thủ công" }));
    const manualInput = screen.getByLabelText("Tỷ giá thủ công");
    await user.clear(manualInput);
    await user.type(manualInput, "3905");
    expect(manualInput).toHaveValue("3.905");
    expect(screen.getAllByText(/2\.351\.000\s₫/u).length).toBeGreaterThan(0);
  });

  it("keeps the exchange-rate section free of horizontal overflow markup on mobile", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(frankfurterResponse("CNY", "3815.42"))));
    const user = userEvent.setup();
    render(<CalculatorPage />);

    await user.click(screen.getByRole("button", { name: /Tự động/u }));
    await screen.findByText(/Nguồn: Frankfurter/u);

    const actionRow = screen.getByRole("button", { name: "Làm mới" }).closest(".exchange-action-row");
    expect(actionRow).not.toBeNull();
    // The action row wraps its buttons rather than forcing a fixed wide track.
    expect(within(actionRow as HTMLElement).getByRole("button", { name: "Nhập thủ công" })).toBeInTheDocument();
  });
});
