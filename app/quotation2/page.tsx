"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

/* ----------------------------- Types ----------------------------- */

type Item = {
  id: string;
  design: string; // data URL
  item: string;
  qty: number;
  gWt: number;
  nWt: number;
  kt: string;
  fine: number;
  ratePerG: number;
  makingRate: number;
  makingBasis: "net" | "gross";
  shape: string;
  size: string;
  pcs: number;
  wtCt: number;
  stoneRate: number;
  stoneAmtManual: number; // used when wt*rate is not given
};

type Charge = { id: string; description: string; amount: number };

type FormState = Record<Exclude<keyof Item, "id">, string>;

/* ----------------------------- Helpers ----------------------------- */

const uid = () => Math.random().toString(36).slice(2, 10);

const num = (v: string | number | undefined) => {
  const n = typeof v === "number" ? v : parseFloat(v ?? "");
  return Number.isFinite(n) ? n : 0;
};

const fmt = (n: number, d = 2) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });

const inr = (n: number) => "₹" + fmt(n);

const metalAmt = (i: Item) => num((i.fine || i.nWt) * i.ratePerG);
const makingAmt = (i: Item) => (i.makingBasis === "gross" ? i.gWt : i.nWt) * i.makingRate;
const stoneAmt = (i: Item) =>
  i.wtCt > 0 && i.stoneRate > 0 ? i.wtCt * i.stoneRate : i.stoneAmtManual;
const rowTotal = (i: Item) => (metalAmt(i) + makingAmt(i) + stoneAmt(i)) * (i.qty || 1);

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
  "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const below1000 = (n: number): string => {
  let s = "";
  if (n >= 100) {
    s += ONES[Math.floor(n / 100)] + " Hundred";
    n %= 100;
    if (n) s += " ";
  }
  if (n >= 20) {
    s += TENS[Math.floor(n / 10)];
    if (n % 10) s += " " + ONES[n % 10];
  } else if (n > 0) {
    s += ONES[n];
  }
  return s;
};

const rupeesInWords = (amount: number): string => {
  const total = Math.round(amount * 100);
  let rupees = Math.floor(total / 100);
  const paise = total % 100;
  if (rupees === 0 && paise === 0) return "Zero Rupees Only";
  const parts: string[] = [];
  const crore = Math.floor(rupees / 10000000);
  rupees %= 10000000;
  const lakh = Math.floor(rupees / 100000);
  rupees %= 100000;
  const thousand = Math.floor(rupees / 1000);
  rupees %= 1000;
  if (crore) parts.push(below1000(crore) + " Crore");
  if (lakh) parts.push(below1000(lakh) + " Lakh");
  if (thousand) parts.push(below1000(thousand) + " Thousand");
  if (rupees) parts.push(below1000(rupees));
  let out = parts.join(" ");
  if (out) out += " Rupees";
  if (paise) out += (out ? " and " : "") + below1000(paise) + " Paise";
  return out + " Only";
};

const emptyForm: FormState = {
  design: "",
  item: "",
  qty: "1",
  gWt: "",
  nWt: "",
  kt: "",
  fine: "",
  ratePerG: "",
  makingRate: "",
  makingBasis: "net",
  shape: "",
  size: "",
  pcs: "",
  wtCt: "",
  stoneRate: "",
  stoneAmtManual: "",
};

const toForm = (i: Item): FormState => ({
  design: i.design,
  item: i.item,
  qty: String(i.qty),
  gWt: i.gWt ? String(i.gWt) : "",
  nWt: i.nWt ? String(i.nWt) : "",
  kt: i.kt,
  fine: i.fine ? String(i.fine) : "",
  ratePerG: i.ratePerG ? String(i.ratePerG) : "",
  makingRate: i.makingRate ? String(i.makingRate) : "",
  makingBasis: i.makingBasis || "net",
  shape: i.shape,
  size: i.size,
  pcs: i.pcs ? String(i.pcs) : "",
  wtCt: i.wtCt ? String(i.wtCt) : "",
  stoneRate: i.stoneRate ? String(i.stoneRate) : "",
  stoneAmtManual: i.stoneAmtManual ? String(i.stoneAmtManual) : "",
});

const fromForm = (f: FormState, id: string): Item => ({
  id,
  design: f.design,
  item: f.item.trim(),
  qty: Math.max(1, Math.floor(num(f.qty)) || 1),
  gWt: num(f.gWt),
  nWt: num(f.nWt),
  kt: f.kt.trim(),
  fine: num(f.fine),
  ratePerG: num(f.ratePerG),
  makingRate: num(f.makingRate),
  makingBasis: f.makingBasis === "gross" ? "gross" : "net",
  shape: f.shape.trim(),
  size: f.size.trim(),
  pcs: Math.floor(num(f.pcs)),
  wtCt: num(f.wtCt),
  stoneRate: num(f.stoneRate),
  stoneAmtManual: num(f.stoneAmtManual),
});

const STORAGE_KEY = "kays-quotation-v1";
const todayISO = () => new Date().toISOString().slice(0, 10);
const displayDate = (iso: string) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

/* ----------------------------- Tailwind class presets ----------------------------- */

const btn =
  "border border-black bg-white px-3.5 py-2 text-[13px] font-semibold text-black hover:bg-neutral-200";
const btnDark =
  "border border-black bg-black px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-neutral-700";
const btnSm = "!px-2.5 !py-1 !text-xs";
const miniBtn =
  "mr-1 border border-black bg-white px-2 py-0.5 text-[11px] hover:bg-neutral-200";
const miniBtnDark =
  "mr-1 border border-black bg-black px-2 py-0.5 text-[11px] text-white hover:bg-neutral-700";

const th =
  "whitespace-nowrap border border-neutral-800 bg-neutral-700 px-1 py-1.5 text-center font-bold text-white";
const th2 =
  "whitespace-nowrap border border-neutral-400 bg-neutral-300 px-1 py-1 text-center text-[11px] font-bold text-black";
const td =
  "h-[78px] border-x border-neutral-300 bg-white px-1.5 py-1 align-top print:h-16";

const lineInput =
  "min-w-0 flex-1 border-0 border-b border-dashed border-neutral-400 bg-transparent px-1 py-0.5 text-[15px] font-bold outline-none focus:border-black focus:bg-neutral-100";
const modalLabel = "flex flex-col gap-1 text-xs font-bold";
const modalInput =
  "border border-neutral-500 px-2 py-1.5 text-[13px] font-normal focus:outline focus:outline-2 focus:outline-black";

/* ----------------------------- Page ----------------------------- */

export default function QuotationPage() {
  const [client, setClient] = useState({ name: "", phone: "", address: "", email: "" });
  const [meta, setMeta] = useState({ no: "26_27_QT001090", date: todayISO(), dueDate: "" });
  const [items, setItems] = useState<Item[]>([]);
  const [charges, setCharges] = useState<Charge[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const fileRef = useRef<HTMLInputElement>(null);

  const [chargeDesc, setChargeDesc] = useState("");
  const [chargeAmt, setChargeAmt] = useState("");
  const [editingChargeId, setEditingChargeId] = useState<string | null>(null);

  /* persistence */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.client) setClient(d.client);
        if (d.meta) setMeta(d.meta);
        if (Array.isArray(d.items)) {
          setItems(d.items.map((item: Item) => ({
            ...item,
            makingBasis: item.makingBasis === "gross" ? "gross" : "net",
          })));
        }
        if (Array.isArray(d.charges)) setCharges(d.charges);
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ client, meta, items, charges }));
    } catch {
      /* storage full – ignore */
    }
  }, [client, meta, items, charges, loaded]);

  /* totals */
  const totals = useMemo(() => {
    const fine = items.reduce((s, i) => s + i.fine * i.qty, 0);
    const ct = items.reduce((s, i) => s + i.wtCt * i.qty, 0);
    const sub = items.reduce((s, i) => s + rowTotal(i), 0);
    const other = charges.reduce((s, c) => s + c.amount, 0);
    return { fine, ct, sub, other, final: sub + other };
  }, [items, charges]);

  /* item CRUD */
  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };
  const openEdit = (i: Item) => {
    setEditingId(i.id);
    setForm(toForm(i));
    setModalOpen(true);
  };
  const saveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.item.trim()) return;
    if (editingId) {
      setItems((prev) => prev.map((i) => (i.id === editingId ? fromForm(form, editingId) : i)));
    } else {
      setItems((prev) => [...prev, fromForm(form, uid())]);
    }
    setModalOpen(false);
  };
  const duplicateItem = (i: Item) =>
    setItems((prev) => {
      const idx = prev.findIndex((p) => p.id === i.id);
      return [...prev.slice(0, idx + 1), { ...i, id: uid() }, ...prev.slice(idx + 1)];
    });
  const deleteItem = (id: string) => {
    if (confirm("Delete this item?")) setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 160;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        setForm((p) => ({ ...p, design: c.toDataURL("image/jpeg", 0.8) }));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(f);
  };

  /* charge CRUD */
  const resetChargeForm = () => {
    setChargeDesc("");
    setChargeAmt("");
    setEditingChargeId(null);
  };
  const saveCharge = () => {
    if (!chargeDesc.trim()) return;
    const amount = num(chargeAmt);
    if (editingChargeId) {
      setCharges((p) =>
        p.map((c) => (c.id === editingChargeId ? { ...c, description: chargeDesc.trim(), amount } : c))
      );
    } else {
      setCharges((p) => [...p, { id: uid(), description: chargeDesc.trim(), amount }]);
    }
    resetChargeForm();
  };
  const editCharge = (c: Charge) => {
    setEditingChargeId(c.id);
    setChargeDesc(c.description);
    setChargeAmt(String(c.amount));
  };
  const deleteCharge = (id: string) => {
    setCharges((p) => p.filter((c) => c.id !== id));
    if (editingChargeId === id) resetChargeForm();
  };

  const resetAll = () => {
    if (!confirm("Clear the whole quotation?")) return;
    setClient({ name: "", phone: "", address: "", email: "" });
    setMeta({ no: "", date: todayISO(), dueDate: "" });
    setItems([]);
    setCharges([]);
  };

  const setF = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="min-h-screen bg-neutral-200 p-4 font-sans text-[13px] text-black print:bg-white print:p-0 [print-color-adjust:exact]">
      {/* A4 landscape for printing */}
      <style>{`@media print{@page{size:A4 landscape;margin:8mm}}`}</style>

      {/* toolbar */}
      <div className="mx-auto mb-3 flex max-w-[1500px] flex-wrap gap-2 print:hidden">
        <button className={btnDark} onClick={openAdd}>+ Add Item</button>
        <button className={btn} onClick={() => window.print()}>Print / Save PDF</button>
        <button className={`${btn} ml-auto border-neutral-500 text-neutral-700`} onClick={resetAll}>
          Clear All
        </button>
      </div>

      <div id="print-invoice" className="mx-auto max-w-[1500px] border-2 border-black bg-white print:max-w-none">
        {/* Header */}
        <div className="flex flex-col border-b border-black md:flex-row">
          <div className="flex items-center justify-center border-b border-black p-2.5 md:w-[380px] md:border-b-0 md:border-r">
<img src="/kd-logo.png" alt="Kays Diamonds logo" className="h-[118px] w-[118px] object-contain" />
          </div>
          <div className="px-1.5 py-1 text-base leading-[22px]">
            <h1 className="m-0 text-[34px] font-extrabold leading-10">KAYS DIAMONDS</h1>
            <div>G-1111, Surat Diamond Bourse, Surat, Gujarat, 395007</div>
            <div>Contact: +91 823 7682001</div>
            <div>GSTIN: 24EEFPG4417A1Z5</div>
            <div>
              website:{" "}
              <a href="https://www.kaysdiamonds.com" className="underline">
                www.kaysdiamonds.com
              </a>
            </div>
          </div>
        </div>

        <div className="border-b border-black bg-neutral-300 py-[3px] text-center text-[17px] font-bold">
          Quotation Order
        </div>

        {/* Client / Invoice details */}
        <div className="flex flex-col md:flex-row">
          <div className="flex-1 md:border-r md:border-black">
            <div className="border-b border-black py-[3px] text-center text-base font-bold">
              Client Details
            </div>
            <div className="px-1 py-[3px]">
              {(
                [
                  ["Client Name:", "name"],
                  ["Phone:", "phone"],
                  ["Address:", "address"],
                  ["Email id:", "email"],
                ] as const
              ).map(([label, key]) => (
                <label key={key} className="flex h-[26px] items-center gap-2 text-[15px]">
                  <b className="whitespace-nowrap">{label}</b>
                  <input
                    className={lineInput}
                    value={client[key]}
                    onChange={(e) => setClient({ ...client, [key]: e.target.value })}
                  />
                </label>
              ))}
            </div>
          </div>
          <div className="flex-1">
            <div className="border-b border-black py-[3px] text-center text-base font-bold">
              Invoice Details
            </div>
            <div className="px-1 py-[3px]">
              <label className="flex h-[26px] items-center gap-2 text-[15px]">
                <b className="whitespace-nowrap">Quotation No.:</b>
                <input
                  className={lineInput}
                  value={meta.no}
                  onChange={(e) => setMeta({ ...meta, no: e.target.value })}
                />
              </label>
              <label className="flex h-[26px] items-center gap-2 text-[15px]">
                <b className="whitespace-nowrap">Date:</b>
                <input
                  type="date"
                  data-empty={!meta.date ? "true" : undefined}
                  className={`date-field ${lineInput} print:hidden`}
                  value={meta.date}
                  onChange={(e) => setMeta({ ...meta, date: e.target.value })}
                />
                <span className="hidden font-bold print:inline">{displayDate(meta.date)}</span>
              </label>
              <label className="flex h-[26px] items-center gap-2 text-[15px]">
                <b className="whitespace-nowrap">Due Date:</b>
                <input
                  type="date"
                  data-empty={!meta.dueDate ? "true" : undefined}
                  className={`date-field ${lineInput} print:hidden`}
                  value={meta.dueDate}
                  onChange={(e) => setMeta({ ...meta, dueDate: e.target.value })}
                />
                <span className="hidden font-bold print:inline">{displayDate(meta.dueDate)}</span>
              </label>
            </div>
          </div>
        </div>

        <div className="border-y border-black bg-neutral-300 py-[3px] text-center text-[17px] font-bold">
          PARTICULARS
        </div>

        {/* Particulars table */}
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[1250px] border-collapse text-xs print:min-w-0 print:text-[10px]">
            <thead>
              <tr>
                <th rowSpan={2} className={`${th} w-[34px]`}>#</th>
                <th rowSpan={2} className={`${th} w-[90px]`}>Design</th>
                <th rowSpan={2} className={`${th} min-w-[140px]`}>Item</th>
                <th rowSpan={2} className={`${th} w-10`}>Qty</th>
                <th colSpan={6} className={th}>Metal</th>
                <th colSpan={2} className={th}>Making</th>
                <th colSpan={6} className={th}>Diamond / Stone</th>
                <th rowSpan={2} className={`${th} w-[110px]`}>Amt (₹)</th>
                <th rowSpan={2} className={`${th} w-[130px] print:hidden`}>Actions</th>
              </tr>
              <tr>
                {["G. Wt (g)", "N. Wt (g)", "KT", "Fine", "Rate/g (₹)", "Amt", "Rate", "Amt (₹)", "Shape", "Size", "Pcs", "Wt (ct)", "Rate", "Amt"].map(
                  (h, k) => (
                    <th key={k} className={th2}>{h}</th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr>
                  <td colSpan={20} className="h-[60px] border-x border-neutral-300 text-center align-middle text-neutral-500">
                    No items yet. Click <b>+ Add Item</b> to begin.
                  </td>
                </tr>
              )}
              {items.map((i, idx) => (
                <tr key={i.id}>
                  <td className={`${td} text-center`}>{idx + 1}</td>
                  <td className={`${td} text-center`}>
                    {i.design ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.design} alt={i.item} className="mx-auto block h-[60px] w-[60px] border border-neutral-400 object-cover" />
                    ) : null}
                  </td>
                  <td className={td}>{i.item}</td>
                  <td className={`${td} text-right`}>{i.qty}</td>
                  <td className={`${td} text-right`}>{i.gWt ? fmt(i.gWt, 3) : "-"}</td>
                  <td className={`${td} text-right`}>{i.nWt ? fmt(i.nWt, 3) : ""}</td>
                  <td className={`${td} text-center text-neutral-700`}>{i.kt}</td>
                  <td className={`${td} text-right text-neutral-700`}>{i.fine ? fmt(i.fine, 3) : ""}</td>
                  <td className={`${td} text-right`}>{i.ratePerG ? fmt(i.ratePerG) : ""}</td>
                  <td className={`${td} text-right`}>{i.ratePerG ? fmt(metalAmt(i)) : ""}</td>
                  <td className={`${td} text-right`}>{i.makingRate ? fmt(i.makingRate) : ""}</td>
                  <td className={`${td} text-right text-neutral-700`}>{i.makingRate ? fmt(makingAmt(i)) : ""}</td>
                  <td className={`${td} text-center`}>{i.shape}</td>
                  <td className={`${td} text-center`}>{i.size || (i.shape ? "-" : "")}</td>
                  <td className={`${td} text-center`}>{i.pcs || (i.shape ? "-" : "")}</td>
                  <td className={`${td} text-right`}>{i.wtCt ? fmt(i.wtCt, 3) : ""}</td>
                  <td className={`${td} text-right`}>{i.stoneRate ? fmt(i.stoneRate) : ""}</td>
                  <td className={`${td} bg-neutral-100 text-right text-neutral-700`}>
                    {stoneAmt(i) ? fmt(stoneAmt(i)) : ""}
                  </td>
                  <td className={`${td} bg-neutral-200 text-right font-bold`}>{inr(rowTotal(i))}</td>
                  <td className={`${td} whitespace-nowrap print:hidden`}>
                    <button className={miniBtn} onClick={() => openEdit(i)}>Edit</button>
                    <button className={miniBtn} onClick={() => duplicateItem(i)}>Copy</button>
                    <button className={miniBtnDark} onClick={() => deleteItem(i.id)}>Del</button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-neutral-200 text-xs font-bold [&>td]:h-7 [&>td]:border-y [&>td]:border-black [&>td]:px-1.5">
                <td colSpan={7}></td>
                <td className="text-right">{totals.fine ? fmt(totals.fine, 3) : ""}</td>
                <td colSpan={7}></td>
                <td className="text-right">{totals.ct ? fmt(totals.ct, 3) : ""}</td>
                <td className="text-right">Sub Total</td>
                <td className="text-right">{inr(totals.sub)}</td>
                <td className="print:hidden"></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="h-8" />
        <div className="border-y border-black bg-neutral-300 py-[3px] text-center text-[17px] font-bold">
          OTHER CHARGES
        </div>

        {/* Other charges */}
        <div>
          <div className="flex bg-neutral-700 text-xs font-bold text-white">
            <div className="min-w-0 flex-1" />
            <div className="w-[330px] border-l border-white p-1.5 text-center">Description</div>
            <div className="w-[125px] p-1.5 text-center">Amt (₹)</div>
          </div>

          <div className="flex min-h-[48px]">
            <div className="min-w-0 flex-1" />
            <div className="flex w-full max-w-[455px] flex-col">
              {charges.map((c) => (
                <div key={c.id} className="flex items-center gap-1.5 border-b border-neutral-300 px-1 py-[3px]">
                  <div className="flex-1">{c.description}</div>
                  <div className="w-[90px] text-right">{fmt(c.amount)}</div>
                  <div className="print:hidden">
                    <button className={miniBtn} onClick={() => editCharge(c)}>Edit</button>
                    <button className={miniBtnDark} onClick={() => deleteCharge(c.id)}>Del</button>
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-1.5 px-1 py-[3px] print:hidden">
                <input
                  className="min-w-0 flex-1 border border-neutral-500 px-1.5 py-1 text-xs"
                  placeholder="Description (e.g. Packing)"
                  value={chargeDesc}
                  onChange={(e) => setChargeDesc(e.target.value)}
                />
                <input
                  className="w-[90px] border border-neutral-500 px-1.5 py-1 text-xs"
                  placeholder="Amount"
                  inputMode="decimal"
                  value={chargeAmt}
                  onChange={(e) => setChargeAmt(e.target.value)}
                />
                <button className={`${btnDark} ${btnSm}`} onClick={saveCharge}>
                  {editingChargeId ? "Update" : "Add"}
                </button>
                {editingChargeId && (
                  <button className={`${btn} ${btnSm}`} onClick={resetChargeForm}>Cancel</button>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end text-xs font-bold text-neutral-600">
            <span className="w-[330px] border border-neutral-300 px-1.5 py-[3px] text-right">Sub Total</span>
            <span className="w-[125px] bg-neutral-100 px-1.5 py-[3px] text-right font-normal">
              {inr(totals.other)}
            </span>
          </div>
          <div className="flex justify-end text-[17px] font-bold text-white">
            <span className="w-[330px] bg-neutral-700 px-1.5 py-[3px] text-right">Final Total</span>
            <span className="w-[125px] bg-neutral-800 px-1.5 py-[3px] text-right text-sm">
              ₹ {fmt(totals.final)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-24 border-y border-black bg-neutral-300 p-1 text-base">
          <b className="min-w-[190px]">Amount in Words - :</b>
          <b>{rupeesInWords(totals.final)}</b>
        </div>

        <div className="border-b border-black bg-neutral-300 px-1 py-[3px] text-xs leading-[18px]">
          <b>Terms &amp; Condition:</b>
          <div>1. Gross weight, net weight, diamond weight, gemstone weight may vary depending on the actual finished product.</div>
          <div>2. Quoted prices are estimates based on the specified diamonds, stones, gold weight and product design; the final product and invoice value may vary accordingly.</div>
          <div>3. Shipping charges, customs duties and other applicable import charges are not included in the quotation.</div>
          <div>4. Certification, engraving, and any other additional costs incurred during production are not included in the quoted price and will be charged separately, as applicable.</div> 
          <div>4. E.&amp; O.E.</div>
        </div>

        <div className="flex h-[145px]">
          <div className="flex flex-1 items-end justify-center border-r border-black pb-3 text-[15px]">
            <b>Client Signature</b>
          </div>
          <div className="flex flex-1 items-end justify-center pb-3 text-[15px]">
            <b>Authorized Signatory</b>
          </div>
        </div>
      </div>

      {/* Item modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 print:hidden"
          onMouseDown={(e) => e.target === e.currentTarget && setModalOpen(false)}
        >
          <form
            onSubmit={saveItem}
            className="max-h-[92vh] w-full max-w-[760px] overflow-auto border-2 border-black bg-white p-[18px]"
          >
            <h2 className="mb-3 text-lg font-bold">{editingId ? "Edit Item" : "Add Item"}</h2>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="col-span-full">
                <span className="text-xs font-bold">Design image</span>
                <div className="mt-1 flex items-center gap-3">
                  {form.design ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.design} alt="design" className="h-20 w-20 border border-neutral-400 object-cover" />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center border border-neutral-400 bg-neutral-200 text-[11px] text-neutral-500">
                      No image
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input ref={fileRef} type="file" accept="image/*" onChange={onFile} hidden />
                    <button type="button" className={`${btn} ${btnSm}`} onClick={() => fileRef.current?.click()}>
                      Upload
                    </button>
                    {form.design && (
                      <button type="button" className={`${btn} ${btnSm}`} onClick={() => setForm({ ...form, design: "" })}>
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <label className={`${modalLabel} col-span-full`}>
                Item *
                <input required className={modalInput} value={form.item} onChange={setF("item")} />
              </label>
              <label className={modalLabel}>
                Qty
                <input inputMode="numeric" className={modalInput} value={form.qty} onChange={setF("qty")} />
              </label>

              <div className="col-span-full mt-1 bg-neutral-300 px-2 py-[3px] text-xs font-bold">Metal</div>
              <label className={modalLabel}>G. Wt (g)<input inputMode="decimal" className={modalInput} value={form.gWt} onChange={setF("gWt")} /></label>
              <label className={modalLabel}>N. Wt (g)<input inputMode="decimal" className={modalInput} value={form.nWt} onChange={setF("nWt")} /></label>
              <label className={modalLabel}>KT<input placeholder="S925 / 14KT" className={modalInput} value={form.kt} onChange={setF("kt")} /></label>
              <label className={modalLabel}>Fine<input inputMode="decimal" className={modalInput} value={form.fine} onChange={setF("fine")} /></label>
              <label className={modalLabel}>Rate / g (₹)<input inputMode="decimal" className={modalInput} value={form.ratePerG} onChange={setF("ratePerG")} /></label>

              <div className="col-span-full mt-1 bg-neutral-300 px-2 py-[3px] text-xs font-bold">Making</div>
              <label className={modalLabel}>Making Rate (₹/g)<input inputMode="decimal" className={modalInput} value={form.makingRate} onChange={setF("makingRate")} /></label>
              <label className={modalLabel}>
                Making Basis
                <select className="mt-1 block w-full rounded border border-neutral-500 bg-white px-2 py-1 text-sm focus:outline focus:outline-2 focus:outline-black" value={form.makingBasis} onChange={setF("makingBasis")}>
                  <option value="net">Net Weight</option>
                  <option value="gross">Gross Weight</option>
                </select>
              </label>

              <div className="col-span-full mt-1 bg-neutral-300 px-2 py-[3px] text-xs font-bold">Diamond / Stone</div>
              <label className={modalLabel}>Shape<input placeholder="ROUND" className={modalInput} value={form.shape} onChange={setF("shape")} /></label>
              <label className={modalLabel}>Size<input className={modalInput} value={form.size} onChange={setF("size")} /></label>
              <label className={modalLabel}>Pcs<input inputMode="numeric" className={modalInput} value={form.pcs} onChange={setF("pcs")} /></label>
              <label className={modalLabel}>Wt (ct)<input inputMode="decimal" className={modalInput} value={form.wtCt} onChange={setF("wtCt")} /></label>
              <label className={modalLabel}>Rate (₹/ct)<input inputMode="decimal" className={modalInput} value={form.stoneRate} onChange={setF("stoneRate")} /></label>
              <label className={modalLabel}>Manual Amt (₹)<input inputMode="decimal" placeholder="if no ct × rate" className={modalInput} value={form.stoneAmtManual} onChange={setF("stoneAmtManual")} /></label>
            </div>

            <div className="mt-3.5 border border-neutral-300 bg-neutral-100 p-2 text-sm">
              Row total: <b>{inr(rowTotal(fromForm(form, "preview")))}</b>
            </div>

            <div className="mt-3.5 flex justify-end gap-2">
              <button type="button" className={btn} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={btnDark}>{editingId ? "Save Changes" : "Add Item"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}