import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SearchInput } from "@/components/shared/search-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FileUploader } from "@/components/shared/file-uploader";

describe("shared UI components", () => {
  it("SearchInput calls onChange and clears on clear button click", () => {
    const onChange = vi.fn();
    render(<SearchInput value="aditi" onChange={onChange} placeholder="Search…" />);
    const input = screen.getByPlaceholderText("Search…");
    fireEvent.change(input, { target: { value: "vikram" } });
    expect(onChange).toHaveBeenCalledWith("vikram");
    fireEvent.click(screen.getByLabelText("Clear search"));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("StatusBadge renders human-readable status label", () => {
    render(<StatusBadge status="published" />);
    expect(screen.getByText("Published")).toBeInTheDocument();
  });

  it("ConfirmDialog gates destructive action when confirmText is required", () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Delete account?"
        confirmText="DELETE"
        confirmLabel="Confirm Delete"
        onConfirm={onConfirm}
      />,
    );
    const btn = screen.getByRole("button", { name: "Confirm Delete" });
    expect(btn).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "DELETE" } });
    expect(btn).toBeEnabled();
    fireEvent.click(btn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("FileUploader rejects SVG uploads even if passed to file input", () => {
    const onChange = vi.fn();
    render(<FileUploader label="Brand Logo" onChange={onChange} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.accept).not.toContain("svg");

    const svgFile = new File(["<svg onload='alert(1)'/>"], "evil.svg", { type: "image/svg+xml" });
    fireEvent.change(input, { target: { files: [svgFile] } });
    expect(onChange).not.toHaveBeenCalled();
  });
});
