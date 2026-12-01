"use client";

import { useMemo, useState } from "react";

type Item = {
  id: string;
  item: string;
  shape: string;
  quality: string; // percentage, e.g. "100" (blank = 100)
  accessories: string;
  size: string;
  description: string;
  pieces: string;
  weight: string;
};
type ItemFields = Omit<Item, "id">;

type Header = {
  companyName: string;
  address: string;
  email: string;
  gstNo: string; // optional
  title: string;
  voucherNo: string;
  date: string;
  partyVoucherNo: string;
  partyName: string;
  partyGstNo: string; // optional
  remark: string;
};

type ColKey = "sr" | keyof ItemFields | "pure";
type Col = {
  key: ColKey;
  label: string;
  width: number; // relative width
  align?: "left" | "center";
  input?: "text" | "number"; // undefined = computed, no form field
  span2?: boolean;
};

const COLUMNS: Col[] = [
  { key: "sr", label: "Sr.", width: 4 },
  { key: "item", label: "Item", width: 11, input: "text" },
  { key: "shape", label: "Shape", width: 11, input: "text" },
  { key: "quality", label: "Quality", width: 12, input: "number" },
  { key: "accessories", label: "Accessories", width: 11, input: "text" },
  { key: "size", label: "Size", width: 8, input: "text" },
  { key: "description", label: "Description", width: 16, input: "text", span2: true },
  { key: "pieces", label: "Pieces", width: 6, align: "center", input: "number" },
  { key: "weight", label: "Weight", width: 8, align: "center", input: "number" },
  { key: "pure", label: "Pure Wt", width: 8, align: "center" },
];

const emptyItem: ItemFields = {
  item: "",
  shape: "",
  quality: "100",
  accessories: "",
  size: "",
  description: "",
  pieces: "",
  weight: "",
};

const initialHeader: Header = {
  companyName: "KAYS DIAMONDS",
  address:
    "G-1111, Surat Diamond Bourse, Surat, Gujarat, 395007\nContact: +91 823 7682001, web: www.kaysdiamonds.com",
  email: "sahil.gangwani@kaysdiamonds.com",
  gstNo: "",
  title: "Metal Issue",
  voucherNo: "MI-GST/26-27/11",
  date: new Date().toISOString().slice(0, 10),
  partyVoucherNo: "",
  partyName: "",
  partyGstNo: "",
  remark: "",
};

const uid = () => Math.random().toString(36).slice(2, 10);
const num = (v: string) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
// Blank quality is treated as 100% so Pure Wt still works when the column is hidden/empty
const pure = (i: Pick<Item, "weight" | "quality">) =>
  (num(i.weight) * (i.quality.trim() === "" ? 100 : num(i.quality))) / 100;
const fmt3 = (n: number) => n.toFixed(3);
const fmtDate = (iso: string) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
};

const inputCls =
  "w-full rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900";
const labelCls = "mb-1 block text-xs font-medium text-neutral-600";

export default function DiamondVoucher() {
  const [header, setHeader] = useState<Header>(initialHeader);
  const [items, setItems] = useState<Item[]>([
    {
      id: uid(),
      item: "G24K(999)",
      shape: "",
      quality: "100",
      accessories: "",
      size: "",
      description: "",
      pieces: "",
      weight: "41.693",
    },
  ]);
  const [visible, setVisible] = useState<Record<ColKey, boolean>>(
    () =>
      Object.fromEntries(COLUMNS.map((c) => [c.key, true])) as Record<ColKey, boolean>
  );
  const [form, setForm] = useState<ItemFields>(emptyItem);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const cols = COLUMNS.filter((c) => visible[c.key]);
  const formCols = cols.filter((c) => c.input);
  const showPure = visible.pure;

  const totals = useMemo(
    () => ({
      pieces: items.reduce((s, i) => s + num(i.pieces), 0),
      weight: items.reduce((s, i) => s + num(i.weight), 0),
      pure: items.reduce((s, i) => s + pure(i), 0),
    }),
    [items]
  );

  const setH = (k: keyof Header, v: string) =>
    setHeader((h) => ({ ...h, [k]: v }));
  const setF = (k: keyof ItemFields, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));
  const toggleCol = (k: ColKey) =>
    setVisible((v) => ({ ...v, [k]: !v[k] }));

  const resetForm = () => {
    setForm(emptyItem);
    setEditingId(null);
    setError("");
  };

  // CREATE + UPDATE (every field optional; only block a completely blank row)
  const submitItem = () => {
    const hasValue = formCols.some((c) => {
      const v = form[c.key as keyof ItemFields];
      // quality defaults to "100", so don't count it as user input on its own
      return c.key === "quality" ? false : String(v).trim() !== "";
    });
    if (!hasValue && !(visible.quality && form.quality.trim() !== "" && form.quality !== "100"))
      return setError("Fill in at least one field.");
    if (visible.quality && form.quality.trim() !== "" && (num(form.quality) < 0 || num(form.quality) > 100))
      return setError("Quality must be between 0 and 100.");

    if (editingId) {
      setItems((list) =>
        list.map((i) => (i.id === editingId ? { ...form, id: editingId } : i))
      );
    } else {
      setItems((list) => [...list, { ...form, id: uid() }]);
    }
    resetForm();
  };

  // READ into form for editing
  const startEdit = (item: Item) => {
    const { id, ...rest } = item;
    setForm(rest);
    setEditingId(id);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // DELETE
  const removeItem = (id: string) => {
    setItems((list) => list.filter((i) => i.id !== id));
    if (editingId === id) resetForm();
  };

  const clearAll = () => {
    setItems([]);
    resetForm();
  };

  const cellValue = (c: Col, i: Item, idx: number): React.ReactNode => {
    switch (c.key) {
      case "sr":
        return idx + 1;
      case "quality":
        return i.quality.trim() ? `${num(i.quality).toFixed(2)} %` : "";
      case "weight":
        return i.weight.trim() ? fmt3(num(i.weight)) : "";
      case "pure":
        return i.weight.trim() ? fmt3(pure(i)) : "";
      default:
        return i[c.key as keyof ItemFields];
    }
  };

  // Total row: label spans every visible column before the first numeric total column
  const totalCols: ColKey[] = ["pieces", "weight", "pure"];
  const firstTotalIdx = cols.findIndex((c) => totalCols.includes(c.key));
  const labelSpan = firstTotalIdx === -1 ? cols.length : firstTotalIdx;
  const totalCells = cols.slice(firstTotalIdx === -1 ? cols.length : firstTotalIdx);

  const minRows = 14;
  const fillerRows = Math.max(0, minRows - items.length);

  return (
    <div className="min-h-screen bg-neutral-100 p-4 text-neutral-900 print:bg-white print:p-0">
      {/* ================= CONTROLS (hidden in print) ================= */}
      <div className="mx-auto mb-6 max-w-6xl space-y-4 print:hidden">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Voucher Builder</h1>
          <div className="flex gap-2">
            <button
              onClick={clearAll}
              className="rounded border border-neutral-400 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-200"
            >
              Clear Items
            </button>
            <button
              onClick={() => window.print()}
              className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
            >
              Print / Save PDF
            </button>
          </div>
        </div>

        {/* Column toggles */}
        <section className="rounded-lg border border-neutral-300 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-700">
            Table Columns <span className="font-normal normal-case text-neutral-500">(tick to show on voucher)</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {COLUMNS.map((c) => (
              <label
                key={c.key}
                className={`flex cursor-pointer select-none items-center gap-2 rounded border px-3 py-1.5 text-sm ${
                  visible[c.key]
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-300 bg-white text-neutral-600"
                }`}
              >
                <input
                  type="checkbox"
                  className="hidden"
                  checked={visible[c.key]}
                  onChange={() => toggleCol(c.key)}
                />
                {visible[c.key] ? "✓" : "+"} {c.label}
              </label>
            ))}
          </div>
        </section>

        {/* Voucher details */}
        <section className="rounded-lg border border-neutral-300 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-700">
            Voucher Details
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className={labelCls}>Company Name</label>
              <input className={inputCls} value={header.companyName} onChange={(e) => setH("companyName", e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input className={inputCls} value={header.email} onChange={(e) => setH("email", e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>GST No (optional)</label>
              <input className={inputCls} value={header.gstNo} onChange={(e) => setH("gstNo", e.target.value.toUpperCase())} />
            </div>
            <div className="md:col-span-3">
              <label className={labelCls}>Address</label>
              <textarea rows={2} className={inputCls} value={header.address} onChange={(e) => setH("address", e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Voucher Title</label>
              <input className={inputCls} value={header.title} onChange={(e) => setH("title", e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Voucher No</label>
              <input className={inputCls} value={header.voucherNo} onChange={(e) => setH("voucherNo", e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Date</label>
              <input type="date" data-empty={!header.date ? "true" : undefined} className={`date-field ${inputCls}`} value={header.date} onChange={(e) => setH("date", e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Party Name</label>
              <input className={inputCls} value={header.partyName} onChange={(e) => setH("partyName", e.target.value.toUpperCase())} />
            </div>
            <div>
              <label className={labelCls}>Party Voucher No</label>
              <input className={inputCls} value={header.partyVoucherNo} onChange={(e) => setH("partyVoucherNo", e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Party GST No (optional)</label>
              <input className={inputCls} value={header.partyGstNo} onChange={(e) => setH("partyGstNo", e.target.value.toUpperCase())} />
            </div>
            <div className="md:col-span-3">
              <label className={labelCls}>Remark</label>
              <input className={inputCls} value={header.remark} onChange={(e) => setH("remark", e.target.value)} />
            </div>
          </div>
        </section>

        {/* Item form (create / update) */}
        <section className="rounded-lg border border-neutral-300 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-700">
              {editingId ? "Edit Item" : "Add Item"}
            </h2>
            {editingId && (
              <span className="rounded bg-neutral-900 px-2 py-0.5 text-xs text-white">
                Editing
              </span>
            )}
          </div>
          {formCols.length === 0 && (
            <p className="text-sm text-neutral-500">
              No input columns are visible. Turn one on above to add item data.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {formCols.map((c) => {
              const k = c.key as keyof ItemFields;
              return (
                <div key={c.key} className={c.span2 ? "col-span-2" : ""}>
                  <label className={labelCls}>
                    {c.label}
                    {c.key === "quality" ? " %" : c.key === "weight" ? " (g)" : ""}
                  </label>
                  <input
                    type={c.input}
                    min={c.input === "number" ? 0 : undefined}
                    max={c.key === "quality" ? 100 : undefined}
                    step={c.key === "weight" ? "0.001" : c.key === "quality" ? "0.01" : undefined}
                    className={inputCls}
                    value={form[k]}
                    onChange={(e) => setF(k, e.target.value)}
                  />
                </div>
              );
            })}
            {showPure && (
              <div>
                <label className={labelCls}>Pure Wt (auto)</label>
                <input readOnly className={`${inputCls} bg-neutral-100`} value={fmt3(pure(form))} />
              </div>
            )}
          </div>
          {error && <p className="mt-2 text-sm text-neutral-900 underline">{error}</p>}
          <div className="mt-4 flex gap-2">
            <button
              onClick={submitItem}
              disabled={formCols.length === 0}
              className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {editingId ? "Update Item" : "Add Item"}
            </button>
            {editingId && (
              <button
                onClick={resetForm}
                className="rounded border border-neutral-400 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-200"
              >
                Cancel
              </button>
            )}
          </div>
        </section>
      </div>

      {/* ================= VOUCHER (print area) ================= */}
      <div id="print-invoice" className="mx-auto w-full max-w-6xl border border-neutral-900 bg-white print:max-w-none print:border">
        {/* Header */}
        <div className="grid grid-cols-12 gap-2 px-4 pb-3 pt-3">
          {/* Left: company */}
          <div className="col-span-5">
            <h2 className="text-xl font-bold tracking-wide">{header.companyName}</h2>
            <p className="mt-1 whitespace-pre-line text-[13px] leading-snug text-neutral-800">
              {header.address}
            </p>
            <p className="mt-3 text-sm font-bold">Email : {header.email}</p>
            {header.gstNo.trim() && (
              <p className="mt-3 text-lg font-bold text-neutral-700">
                GST No : {header.gstNo}
              </p>
            )}
          </div>

          {/* Middle: logo placeholder */}
          <div className="col-span-2 flex items-start justify-center pt-5">
            <div className="flex h-14 w-28 items-center justify-center  text-center text-[11px] font-semibold tracking-widest text-neutral-600">
              <img src="/kd-logo.png" alt="Kays Diamonds logo" className="h-[118px] w-[118px] object-contain" />
            </div>
          </div>

          {/* Right: voucher meta */}
          <div className="col-span-5 text-sm">
            <p className="text-right text-sm font-bold">{header.title}</p>
            <div className="mt-3 grid grid-cols-[110px_1fr] gap-y-3 pl-6">
              <span className="font-bold">NO</span>
              <span className="font-bold">: {header.voucherNo}</span>
              <span className="font-bold">DATE</span>
              <span className="font-bold">: {fmtDate(header.date)}</span>
            </div>
            <p className="mt-4 pl-6 text-[13px] font-bold">
              Party Voucher No : {header.partyVoucherNo}
            </p>
            <p className="mt-1 pl-6 text-base font-bold">To : {header.partyName}</p>
            {header.partyGstNo.trim() && (
              <p className="mt-3 text-start text-sm font-bold text-neutral-700">
                Party GST No : {header.partyGstNo}
              </p>
            )}
          </div>
        </div>

        {/* Table */}
        <table className="w-full table-fixed border-collapse border-y border-neutral-900 text-sm">
          <colgroup>
            {cols.map((c) => (
              <col key={c.key} style={{ width: `${c.width}%` }} />
            ))}
            <col className="print:hidden" style={{ width: "5%" }} />
          </colgroup>
          <thead>
            <tr className="border-b border-neutral-900 text-xs font-bold">
              {cols.map((c) => (
                <th
                  key={c.key}
                  className={`border-r border-neutral-900 px-1.5 py-1.5 ${
                    c.align === "center" ? "text-center" : "text-left"
                  }`}
                >
                  {c.label}
                </th>
              ))}
              <th className="px-1.5 py-1.5 text-center print:hidden">Act</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i, idx) => (
              <tr
                key={i.id}
                className={`h-8 align-top ${editingId === i.id ? "bg-neutral-200 print:bg-white" : ""}`}
              >
                {cols.map((c) => (
                  <td
                    key={c.key}
                    className={`break-words border-r border-neutral-900 px-1.5 py-1 ${
                      c.align === "center" ? "text-center" : ""
                    } ${c.key === "weight" || c.key === "pure" ? "font-bold" : ""}`}
                  >
                    {cellValue(c, i, idx)}
                  </td>
                ))}
                <td className="px-1 py-1 text-center print:hidden">
                  <div className="flex flex-col items-center gap-1">
                    <button
                      onClick={() => startEdit(i)}
                      className="w-full rounded bg-neutral-800 px-1 py-0.5 text-[10px] text-white hover:bg-neutral-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => removeItem(i.id)}
                      className="w-full rounded border border-neutral-500 px-1 py-0.5 text-[10px] hover:bg-neutral-200"
                    >
                      Del
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {/* Filler rows keep column lines running like the reference */}
            {Array.from({ length: fillerRows }).map((_, n) => (
              <tr key={`f-${n}`} className="h-7">
                {cols.map((c) => (
                  <td key={c.key} className="border-r border-neutral-900" />
                ))}
                <td className="print:hidden" />
              </tr>
            ))}

            {/* Total */}
            {cols.length > 0 && (
              <tr className="border-t border-neutral-900 text-sm font-bold">
                {labelSpan > 0 && (
                  <td
                    colSpan={labelSpan}
                    className={`px-3 py-1.5 text-right ${
                      totalCells.length ? "border-r border-neutral-900" : ""
                    }`}
                  >
                    Total
                  </td>
                )}
                {totalCells.map((c) => (
                  <td
                    key={c.key}
                    className="border-r border-neutral-900 px-1.5 py-1.5 text-center"
                  >
                    {c.key === "pieces"
                      ? totals.pieces || ""
                      : c.key === "weight"
                      ? fmt3(totals.weight)
                      : c.key === "pure"
                      ? fmt3(totals.pure)
                      : ""}
                  </td>
                ))}
                <td className="print:hidden" />
              </tr>
            )}
          </tbody>
        </table>

        {/* Remark */}
        <div className="px-3 py-2 text-sm">Remark : {header.remark}</div>
        <div className="mx-3 border-t border-neutral-900" />

        {/* Notes */}
        <div className="px-3 py-1.5 text-center text-[10px] leading-snug text-neutral-800">
          <p>NOTE : WEIGHT FOR METALS ARE IN GRAMS &amp; GEMS ARE IN CARAT.</p>
          <p>
            All Rights Reserved by {header.companyName} for any error or mistake while making data entry.
          </p>
        </div>

        {/* Signatures */}
        <div className="mt-12 flex items-end justify-between px-3 pb-3">
          <div className="w-52 border-t border-neutral-900 pt-1 text-center text-base font-bold">
            Sign
          </div>
          <div className="w-72 border-t border-neutral-900 pt-1 text-center text-base font-bold">
            For, {header.companyName}
          </div>
        </div>
      </div>
    </div>
  );
}