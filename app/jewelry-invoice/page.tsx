"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

/* ----------------------------- Types & helpers ----------------------------- */

type Item = {
  id: string;
  image: string; // data URL
  code: string;
  qty: string;
  gWt: string;
  nWt: string;
  kt: string;
  metalRate: string;
  metalAmtOverride: string;
  makingRate: string;
  makingAmtOverride: string; // empty = auto (making rate x net weight)
  fineOverride: string; // empty = auto (net weight x purity)
  stones: Stone[];
};

type Stone = { id: string; shape: string; size: string; pcs: string; weight: string; rate: string; amountOverride: string };

const blankStone = (): Stone => ({ id: uid(), shape: "ROUND", size: "", pcs: "", weight: "", rate: "", amountOverride: "" });

type Charge = { id: string; description: string; amount: string };

type Company = {
  name: string;
  address: string;
  contact: string;
  gstin: string;
  website: string;
  logo: string;
};

type InvoiceState = {
  company: Company;
  clientName: string;
  phone: string;
  address: string;
  email: string;
  invNo: string;
  date: string;
  dueDate: string;
  items: Item[];
  charges: Charge[];
  declaration: string;
};

/** Fine-gold purity per karat. Fine = net weight x purity. Edit to suit your trade. */
const PURITY: Record<string, number> = {
  "24K": 1,
  "22K": 0.92,
  "18K": 0.76,
  "14K": 0.595,
  "10K": 0.417,
  "9K": 0.375,
  "S22K": 0.925,
};

const uid = () => Math.random().toString(36).slice(2, 10);
const num = (v: string) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
const money = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fixed = (n: number, d = 3) => n.toFixed(d);

const blankItem = (): Item => ({
  id: uid(),
  image: "",
  code: "",
  qty: "1",
  gWt: "",
  nWt: "",
  kt: "14K",
  metalRate: "",
  metalAmtOverride: "",
  makingRate: "",
  makingAmtOverride: "",
  fineOverride: "",
  stones: [blankStone()],
});

const DEFAULT_COMPANY: Company = {
  name: "KAYS DIAMONDS",
  address: "G-1111, Surat Diamond Bourse, Surat, Gujarat, 395007",
  contact: "+91 823 7682001",
  gstin: "24EEFPG4417A1Z5",
  website: "www.kaysdiamonds.com",
  logo: "",
};

const initialState = (): InvoiceState => ({
  company: DEFAULT_COMPANY,
  clientName: "",
  phone: "",
  address: "",
  email: "",
  invNo: "26_27_0001",
  date: "",
  dueDate: "",
  items: [blankItem()],
  charges: [],
  declaration: "",
});

/** Indian-system amount in words, e.g. "Four Thousand One Hundred Seventy Seven Rupees Only" */
function amountInWords(amount: number): string {
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
    "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (n: number) => (n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`);
  const three = (n: number) =>
    `${n >= 100 ? ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " : "") : ""}${n % 100 ? two(n % 100) : ""}`;

  const toWords = (n: number): string => {
    if (n === 0) return "Zero";
    const parts: string[] = [];
    const crore = Math.floor(n / 10000000);
    const lakh = Math.floor((n % 10000000) / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    if (crore) parts.push(`${three(crore)} Crore`);
    if (lakh) parts.push(`${two(lakh)} Lakh`);
    if (thousand) parts.push(`${two(thousand)} Thousand`);
    if (rest) parts.push(three(rest));
    return parts.join(" ");
  };

  const total = Math.round(Math.abs(amount) * 100);
  const rupees = Math.floor(total / 100);
  const paise = total % 100;
  let out = `${toWords(rupees)} Rupees`;
  if (paise) out += ` and ${two(paise)} Paise`;
  return `${out} Only`;
}

/* ------------------------------ Small UI parts ----------------------------- */

const cellInput =
  "w-full bg-transparent px-1 py-1 text-xs outline-none focus:bg-neutral-100 focus:ring-1 focus:ring-neutral-400 print:p-0 print:ring-0";

function Field({
  value,
  onChange,
  className = "",
  placeholder,
  type = "text",
  align = "left",
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  type?: string;
  align?: "left" | "right" | "center";
}) {
  return (
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      data-empty={type === "date" && !value ? "true" : undefined}
      className={`${cellInput} ${type === "date" ? "date-field" : ""} ${
        align === "right" ? "text-right" : align === "center" ? "text-center" : ""
      } ${className}`}
    />
  );
}

function NumField(props: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return <Field {...props} type="number" align="right" />;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function DesignCell({ image, onChange }: { image: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center justify-center">
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) onChange(await readFile(f));
          e.target.value = "";
        }}
      />
      {image ? (
        <div className="relative group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="design" className="h-14 w-14 object-contain" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="no-print absolute -right-1 -top-1 hidden h-4 w-4 rounded-full bg-black text-[10px] leading-4 text-white group-hover:block"
            title="Remove image"
          >
            ×
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="no-print h-14 w-14 border border-dashed border-neutral-400 text-[10px] text-neutral-500 hover:bg-neutral-100"
        >
          + Image
        </button>
      )}
    </div>
  );
}

/* --------------------------------- Page ----------------------------------- */

export default function JewelryInvoicePage() {
  const [s, setS] = useState<InvoiceState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const manufacturerPdfRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState("");
  const [importBusy, setImportBusy] = useState(false);

  // Import manufacturer rows using their PDF text positions, which keeps adjacent columns distinct.
  const importManufacturerPdf = async (file: File): Promise<Item[]> => {
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const bytes = await file.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: bytes }).promise;
      const rows: { x: number; y: number; text: string; pageNo: number }[] = [];
      const extractedImages: { data: string; area: number }[] = [];
      const renderedPages = new Map<number, { canvas: HTMLCanvasElement; viewport: any }>();
      for (let pageNo = 1; pageNo <= doc.numPages; pageNo += 1) {
        const page = await doc.getPage(pageNo);
        const content = await page.getTextContent();
        for (const raw of content.items) {
          if (!("str" in raw) || !raw.str.trim()) continue;
          rows.push({ x: raw.transform[4], y: raw.transform[5], text: raw.str.trim(), pageNo });
        }
        // Rendering the page captures inline images even when the PDF stores them as masks,
        // forms, or other image operators that cannot be decoded as standalone XObjects.
        const viewport = page.getViewport({ scale: 1.5 });
        const pageCanvas = document.createElement("canvas");
        pageCanvas.width = Math.ceil(viewport.width);
        pageCanvas.height = Math.ceil(viewport.height);
        const pageContext = pageCanvas.getContext("2d");
        if (pageContext) {
          await page.render({ canvas: pageCanvas, canvasContext: pageContext, viewport }).promise;
          renderedPages.set(pageNo, { canvas: pageCanvas, viewport });
        }
        const operators = await page.getOperatorList();
        const imageIds: string[] = [];
        operators.fnArray.forEach((op: number, index: number) => {
          if (op === pdfjs.OPS.paintImageXObject) {
            const id = operators.argsArray[index]?.[0];
            if (typeof id === "string") imageIds.push(id);
          }
        });
        for (const imageId of imageIds) {
          const imageObj: any = await new Promise((resolve) => page.objs.get(imageId, resolve));
          if (!imageObj || !imageObj.width || !imageObj.height || !imageObj.data) continue;
          const canvas = document.createElement("canvas");
          canvas.width = imageObj.width;
          canvas.height = imageObj.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          const rgba = new Uint8ClampedArray(imageObj.width * imageObj.height * 4);
          const source = imageObj.data as Uint8Array;
          if (source.length === rgba.length) rgba.set(source);
          else if (source.length === imageObj.width * imageObj.height * 3) {
            for (let i = 0, j = 0; i < source.length; i += 3, j += 4) {
              rgba[j] = source[i]; rgba[j + 1] = source[i + 1]; rgba[j + 2] = source[i + 2]; rgba[j + 3] = 255;
            }
          } else continue;
          ctx.putImageData(new ImageData(rgba, imageObj.width, imageObj.height), 0, 0);
          const max = 420;
          const scale = Math.min(1, max / Math.max(imageObj.width, imageObj.height));
          const thumb = document.createElement("canvas");
          thumb.width = Math.max(1, Math.round(imageObj.width * scale));
          thumb.height = Math.max(1, Math.round(imageObj.height * scale));
          thumb.getContext("2d")?.drawImage(canvas, 0, 0, thumb.width, thumb.height);
          extractedImages.push({ data: thumb.toDataURL("image/jpeg", 0.76), area: imageObj.width * imageObj.height });
        }
      }
      extractedImages.sort((a, b) => b.area - a.area);
      const parsed: Item[] = [];
      const anchors = rows.filter((r) => r.x < 34 && /^\d{1,3}$/.test(r.text) && r.y < 500 && r.y > 100);
      const near = (x: number, y: number, tolerance = 4) => rows.find((r) => Math.abs(r.x - x) < 10 && Math.abs(r.y - y) <= tolerance)?.text ?? "";
      const valueNear = (x: number, y: number) => near(x, y).replace(/,/g, "");
      for (const anchor of anchors) {
        const y = anchor.y;
        const design = near(37, y + 3);
        const model = near(37, y - 19);
        const description = near(37, y - 40);
        const karatText = near(147, y);
        const karatMatch = karatText.match(/(?:9|10|14|18|22|24)\s?K/i);
        const karat = karatMatch ? karatMatch[0].replace(/\s/g, "").toUpperCase() : "14K";
        const amount = valueNear(343, y);
        const item: Item = {
          ...blankItem(),
          code: [design, model, description].filter(Boolean).join(" / "),
          qty: valueNear(134, y) || "1",
          kt: karat,
          gWt: valueNear(172, y),
          nWt: valueNear(201, y),
          fineOverride: valueNear(229, y),
          metalRate: valueNear(257, y),
          metalAmtOverride: valueNear(298, y),
          makingRate: valueNear(315, y),
          makingAmtOverride: amount,
          stones: [{ ...blankStone(), weight: valueNear(651, y), rate: valueNear(678, y), amountOverride: valueNear(711, y), shape: near(557, y).toUpperCase(), size: near(600, y), pcs: valueNear(633, y) }],
          image: "",
        };
        const rendered = renderedPages.get(anchor.pageNo);
        if (rendered) {
          const [left] = rendered.viewport.convertToViewportPoint(24, y);
          const [right] = rendered.viewport.convertToViewportPoint(115, y);
          const topPoint = rendered.viewport.convertToViewportPoint(24, y + 25);
          const bottomPoint = rendered.viewport.convertToViewportPoint(24, y - 25);
          const sx = Math.max(0, Math.floor(left));
          const sy = Math.max(0, Math.floor(topPoint[1]));
          const sw = Math.min(rendered.canvas.width - sx, Math.ceil(right - left));
          const sh = Math.min(rendered.canvas.height - sy, Math.ceil(bottomPoint[1] - topPoint[1]));
          if (sw > 0 && sh > 0) {
            const crop = document.createElement("canvas");
            crop.width = sw;
            crop.height = sh;
            const cropContext = crop.getContext("2d");
            cropContext?.drawImage(rendered.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            const pixels = cropContext?.getImageData(0, 0, sw, sh).data;
            if (pixels && pixels.some((value, index) => index % 4 !== 3 && value < 238)) {
              item.image = crop.toDataURL("image/jpeg", 0.82);
            }
          }
        }
        if (!item.image && extractedImages[parsed.length]) item.image = extractedImages[parsed.length].data;
        if (item.code && (item.gWt || item.nWt || amount)) parsed.push(item);
      }
      if (!parsed.length) {
        throw new Error("No product rows were detected. Scanned PDFs are not supported yet.");
      }
      return parsed;
    } catch (error) {
      console.error("Manufacturer PDF import failed", error);
      throw error;
    }
  };

  const importManufacturerPdfs = async (files: File[]) => {
    setImportBusy(true);
    setImportStatus(`Importing ${files.length} manufacturer bill${files.length === 1 ? "" : "s"}…`);
    const imported: Item[] = [];
    const errors: string[] = [];
    for (const file of files) {
      try {
        imported.push(...(await importManufacturerPdf(file)));
      } catch {
        errors.push(file.name);
      }
    }
    if (imported.length) {
      setS((prev) => ({
        ...prev,
        items: [...prev.items.filter((item) => item.code || item.gWt || item.nWt), ...imported],
      }));
      const summary = `Imported ${imported.length} product${imported.length === 1 ? "" : "s"} from ${files.length - errors.length} bill${files.length - errors.length === 1 ? "" : "s"}.`;
      setImportStatus(errors.length ? `${summary} Could not read: ${errors.join(", ")}.` : `${summary} Review the extracted fields before using the invoice.`);
    } else {
      setImportStatus(errors.length === files.length
        ? `No products imported. Check that the PDFs contain readable text and product rows. Failed: ${errors.join(", ")}.`
        : "No product rows were detected. Scanned PDFs are not supported yet; you can add products manually.");
    }
    setImportBusy(false);
  };

  // Load draft from localStorage (client only)
  useEffect(() => {
    try {
      const raw = localStorage.getItem("jewelry-invoice-draft");
      if (raw) {
        const saved = JSON.parse(raw);
        setS({ ...saved, items: (saved.items ?? []).map((item: any) => ({
          ...item,
          stones: Array.isArray(item.stones) ? item.stones : [{
            ...blankStone(), shape: item.shape ?? "ROUND", size: item.size ?? "", pcs: item.pcs ?? "",
            weight: item.dWt ?? "", rate: item.dRate ?? "", amountOverride: item.dAmtOverride ?? "",
          }],
        })) });
      } else {
        setS((p) => ({ ...p, date: new Date().toISOString().slice(0, 10) }));
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  // Auto-save draft
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("jewelry-invoice-draft", JSON.stringify(s));
    } catch {
      /* storage full (big images) – ignore */
    }
  }, [s, hydrated]);

  const patch = (p: Partial<InvoiceState>) => setS((prev) => ({ ...prev, ...p }));
  const patchCompany = (p: Partial<Company>) =>
    setS((prev) => ({ ...prev, company: { ...prev.company, ...p } }));
  const patchItem = (id: string, p: Partial<Item>) =>
    setS((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === id ? { ...i, ...p } : i)),
    }));
  const patchCharge = (id: string, p: Partial<Charge>) =>
    setS((prev) => ({
      ...prev,
      charges: prev.charges.map((c) => (c.id === id ? { ...c, ...p } : c)),
    }));

  /* ---- calculations ---- */
  const rows = useMemo(
    () =>
      s.items.map((i) => {
        const purity = PURITY[i.kt] ?? 0;
        const fineAuto = num(i.nWt) * purity;
        const fine = i.fineOverride !== "" && i.fineOverride != null ? num(i.fineOverride) : fineAuto;
        const metalAmt = i.metalAmtOverride !== "" && i.metalAmtOverride != null ? num(i.metalAmtOverride) : fine * num(i.metalRate);
        const makingAuto = num(i.makingRate) * num(i.nWt);
        const makingAmt = i.makingAmtOverride !== "" ? num(i.makingAmtOverride) : makingAuto;
        const dAmt = (i.stones ?? []).reduce((sum, stone) => sum + (stone.amountOverride !== "" ? num(stone.amountOverride) : num(stone.weight) * num(stone.rate)), 0);
        return { fine, fineAuto, metalAmt, makingAuto, makingAmt, dAmt, total: metalAmt + makingAmt + dAmt };
      }),
    [s.items]
  );

  const totals = useMemo(() => {
    const fine = rows.reduce((a, r) => a + r.fine, 0);
    const dWt = s.items.reduce((a, i) => a + (i.stones ?? []).reduce((sum, stone) => sum + num(stone.weight), 0), 0);
    const sub = rows.reduce((a, r) => a + r.total, 0);
    const charges = s.charges.reduce((a, c) => a + num(c.amount), 0);
    return { fine, dWt, sub, charges, final: sub + charges };
  }, [rows, s.items, s.charges]);

  const reset = () => {
    if (!confirm("Clear this invoice and start a new one?")) return;
    const next = initialState();
    next.company = s.company;
    next.date = new Date().toISOString().slice(0, 10);
    setS(next);
  };

  /* ---- styling tokens ---- */
  const th = "border border-neutral-400 bg-neutral-800 px-1 py-1.5 text-center text-[11px] font-semibold text-white";
  const th2 = "border border-neutral-400 bg-neutral-200 px-1 py-1 text-center text-[10px] font-semibold text-neutral-800";
  const td = "border-x border-neutral-300 align-top";

  return (
    <div className="min-h-screen bg-neutral-100 py-6 print:bg-white print:py-0">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 8mm; }
          .no-print { display: none !important; }
          input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
          input[type=number] { -moz-appearance: textfield; }
          input[type=date]::-webkit-calendar-picker-indicator { display: none !important; -webkit-appearance: none; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        input[type=number]::-webkit-outer-spin-button,
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
        input[type=date]::-webkit-calendar-picker-indicator { cursor: pointer; }
      `}</style>

      {/* Toolbar */}
      <div className="no-print mx-auto mb-4 flex max-w-[1400px] items-center justify-between px-4">
        <h1 className="text-lg font-semibold text-neutral-900">Jewelry Invoice</h1>
        <div className="flex gap-2">
          <input
            ref={manufacturerPdfRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length) void importManufacturerPdfs(files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={importBusy}
            onClick={() => manufacturerPdfRef.current?.click()}
            className="rounded border border-neutral-800 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100 disabled:opacity-50"
          >
            {importBusy ? "Importing PDFs…" : "Import Manufacturer Bills"}
          </button>
          <button
            onClick={() => patch({ items: [...s.items, blankItem()] })}
            className="rounded border border-neutral-800 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
          >
            + Add Item
          </button>
          <button
            onClick={reset}
            className="rounded border border-neutral-400 bg-white px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-100"
          >
            New Invoice
          </button>
          <button
            onClick={() => window.print()}
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-black"
          >
            Print / Save PDF
          </button>
        </div>
      </div>
      {importStatus && (
        <div className="no-print mx-auto mb-3 max-w-[1400px] px-4 text-sm text-neutral-700" role="status">
          {importStatus}
        </div>
      )}

      {/* Invoice sheet */}
      <div className="mx-auto max-w-[1400px] overflow-x-auto px-4 print:max-w-none print:overflow-visible print:px-0">
        <div className="min-w-[1180px] border-2 border-black bg-white text-black">
          {/* ---------- Header ---------- */}
          <div className="grid grid-cols-[370px_1fr] border-b border-black">
            <div className="flex items-center justify-center border-r border-black p-3">
              <input
                ref={logoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) patchCompany({ logo: await readFile(f) });
                  e.target.value = "";
                }}
              />
              {s.company.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.company.logo}
                  alt="logo"
                  onClick={() => logoRef.current?.click()}
                  className="max-h-28 max-w-[250px] cursor-pointer object-contain"
                  title="Click to change logo"
                />
              ) : (
                <button
                  onClick={() => logoRef.current?.click()}
                  className="flex h-28 w-48 flex-col items-center justify-center gap-1 text-neutral-800 hover:bg-neutral-100"
                  title="Click to upload logo"
                >
                  <svg viewBox="0 0 100 90" className="h-16 w-20" fill="currentColor">
                    <polygon points="20,0 80,0 100,30 50,90 0,30" />
                  </svg>
                  <span className="no-print text-[10px] text-neutral-500">Upload logo</span>
                </button>
              )}
            </div>
            <div className="p-1">
              <Field
                value={s.company.name}
                onChange={(v) => patchCompany({ name: v })}
                className="!text-3xl font-extrabold tracking-wide"
              />
              <Field value={s.company.address} onChange={(v) => patchCompany({ address: v })} className="!text-[15px]" />
              <div className="flex items-center">
                <span className="pl-1 text-[15px]">Contact:</span>
                <Field value={s.company.contact} onChange={(v) => patchCompany({ contact: v })} className="!text-[15px]" />
              </div>
              <div className="flex items-center">
                <span className="pl-1 text-[15px]">GSTIN:</span>
                <Field value={s.company.gstin} onChange={(v) => patchCompany({ gstin: v })} className="!text-[15px]" />
              </div>
              <div className="flex items-center">
                <span className="pl-1 text-[15px]">website:</span>
                <Field value={s.company.website} onChange={(v) => patchCompany({ website: v })} className="!text-[15px] underline" />
              </div>
            </div>
          </div>

          {/* ---------- INVOICE bar ---------- */}
          <div className="border-b border-black bg-neutral-300 py-0.5 text-center text-[17px] font-bold">INVOICE</div>

          {/* ---------- Client / Invoice details ---------- */}
          <div className="grid grid-cols-2 border-b border-black">
            <div className="border-r border-black">
              <div className="border-b border-black py-0.5 text-center text-sm font-bold">Client Details</div>
              {(
                [
                  ["Client Name:", "clientName"],
                  ["Phone:", "phone"],
                  ["Address:", "address"],
                  ["Email id:", "email"],
                ] as const
              ).map(([label, key]) => (
                <div key={key} className="flex items-center px-1">
                  <span className="w-28 shrink-0 text-sm font-bold">{label}</span>
                  <Field value={s[key]} onChange={(v) => patch({ [key]: v } as Partial<InvoiceState>)} className="!text-sm font-bold" />
                </div>
              ))}
            </div>
            <div>
              <div className="border-b border-black py-0.5 text-center text-sm font-bold">Invoice Details</div>
              <div className="flex items-center px-1">
                <span className="w-24 shrink-0 text-sm font-bold">Inv No.:</span>
                <Field value={s.invNo} onChange={(v) => patch({ invNo: v })} className="!text-sm font-bold" />
              </div>
              <div className="flex items-center px-1">
                <span className="w-24 shrink-0 text-sm font-bold">Date:</span>
                <Field type="date" value={s.date} onChange={(v) => patch({ date: v })} className="!text-sm font-bold" />
              </div>
              <div className="flex items-center px-1">
                <span className="w-24 shrink-0 text-sm font-bold">Due Date:</span>
                <Field type="date" value={s.dueDate} onChange={(v) => patch({ dueDate: v })} className="!text-sm font-bold" />
              </div>
              <div className="h-[26px]" />
            </div>
          </div>

          {/* ---------- PARTICULARS ---------- */}
          <div className="border-b border-black bg-neutral-300 py-0.5 text-center text-sm font-bold">PARTICULARS</div>

          <table className="w-full table-fixed border-collapse text-xs">
            <colgroup>
              <col style={{ width: 28 }} />
              <col style={{ width: 84 }} />
              <col style={{ width: 150 }} />
              <col style={{ width: 40 }} />
              {/* metal */}
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 74 }} />
              {/* making */}
              <col style={{ width: 66 }} />
              <col style={{ width: 78 }} />
              {/* diamond */}
              <col style={{ width: 72 }} />
              <col style={{ width: 56 }} />
              <col style={{ width: 46 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 62 }} />
              <col style={{ width: 74 }} />
              {/* total */}
              <col style={{ width: 92 }} />
              <col className="no-print" style={{ width: 28 }} />
            </colgroup>
            <thead>
              <tr>
                <th rowSpan={2} className={th}>#</th>
                <th rowSpan={2} className={th}>Design</th>
                <th rowSpan={2} className={th}>Item</th>
                <th rowSpan={2} className={th}>Qty</th>
                <th colSpan={6} className={th}>Metal</th>
                <th colSpan={2} className={th}>Making</th>
                <th colSpan={6} className={th}>Diamond / Stone</th>
                <th rowSpan={2} className={th}>Amt (₹)</th>
                <th rowSpan={2} className="no-print border border-neutral-400 bg-neutral-800" />
              </tr>
              <tr>
                {["G. Wt (g)", "N. Wt (g)", "KT", "Fine", "Rate/g (₹)", "Amt"].map((h) => (
                  <th key={h} className={th2}>{h}</th>
                ))}
                {["Rate", "Amt (₹)"].map((h) => (
                  <th key={h} className={th2}>{h}</th>
                ))}
                {["Shape", "Size", "Pcs", "Wt (ct)", "Rate", "Amt"].map((h) => (
                  <th key={h} className={th2}>{h}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {s.items.map((it, idx) => {
                const r = rows[idx];
                return (
                  <tr key={it.id} className="h-[78px]">
                    <td className={`${td} pt-1 text-center`}>{idx + 1}</td>
                    <td className={`${td} p-1`}>
                      <DesignCell image={it.image} onChange={(v) => patchItem(it.id, { image: v })} />
                    </td>
                    <td className={`${td} font-semibold`}>
                      <Field value={it.code} placeholder="Item code" onChange={(v) => patchItem(it.id, { code: v })} className="font-semibold" />
                    </td>
                    <td className={td}><NumField value={it.qty} onChange={(v) => patchItem(it.id, { qty: v })} /></td>

                    <td className={td}><NumField value={it.gWt} onChange={(v) => patchItem(it.id, { gWt: v })} /></td>
                    <td className={td}><NumField value={it.nWt} onChange={(v) => patchItem(it.id, { nWt: v })} /></td>
                    <td className={td}>
                      <select
                        value={it.kt}
                        onChange={(e) => patchItem(it.id, { kt: e.target.value })}
                        className="w-full bg-transparent px-1 py-1 text-right text-xs outline-none focus:bg-neutral-100 print:appearance-none print:p-0"
                      >
                        {Object.keys(PURITY).map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </td>
                    <td className={td}>
                      <NumField
                        value={
                          it.fineOverride !== "" && it.fineOverride != null
                            ? it.fineOverride
                            : r.fineAuto
                            ? fixed(r.fineAuto)
                            : ""
                        }
                        onChange={(v) => patchItem(it.id, { fineOverride: v })}
                      />
                    </td>
                    <td className={td}><NumField value={it.metalRate} onChange={(v) => patchItem(it.id, { metalRate: v })} /></td>
                    <td className={td}><NumField value={it.metalAmtOverride != null && it.metalAmtOverride !== "" ? it.metalAmtOverride : r.metalAmt ? String(+r.metalAmt.toFixed(2)) : ""} onChange={(v) => patchItem(it.id, { metalAmtOverride: v })} /></td>

                    <td className={td}><NumField value={it.makingRate} onChange={(v) => patchItem(it.id, { makingRate: v, makingAmtOverride: "" })} /></td>
                    <td className={td}>
                      <NumField
                        value={it.makingAmtOverride !== "" ? it.makingAmtOverride : r.makingAuto ? String(+r.makingAuto.toFixed(2)) : ""}
                        onChange={(v) => patchItem(it.id, { makingAmtOverride: v })}
                      />
                    </td>

                    {(["shape", "size", "pcs", "weight", "rate", "amountOverride"] as const).map((field) => (
                      <td key={field} className={`${td} p-0`}>
                        {(it.stones ?? [blankStone()]).map((stone, stoneIndex) => (
                          <div key={stone.id} className="flex min-h-[34px] items-center border-b border-neutral-200 last:border-b-0">
                            {field === "shape" ? <Field value={stone.shape} onChange={(v) => patchItem(it.id, { stones: it.stones.map((x) => x.id === stone.id ? { ...x, shape: v.toUpperCase() } : x) })} /> : null}
                            {field === "size" ? <Field value={stone.size} placeholder="-" align="center" onChange={(v) => patchItem(it.id, { stones: it.stones.map((x) => x.id === stone.id ? { ...x, size: v } : x) })} /> : null}
                            {field === "pcs" ? <NumField value={stone.pcs} onChange={(v) => patchItem(it.id, { stones: it.stones.map((x) => x.id === stone.id ? { ...x, pcs: v } : x) })} /> : null}
                            {field === "weight" ? <NumField value={stone.weight} onChange={(v) => patchItem(it.id, { stones: it.stones.map((x) => x.id === stone.id ? { ...x, weight: v } : x) })} /> : null}
                            {field === "rate" ? <NumField value={stone.rate} onChange={(v) => patchItem(it.id, { stones: it.stones.map((x) => x.id === stone.id ? { ...x, rate: v, amountOverride: "" } : x) })} /> : null}
                            {field === "amountOverride" ? <NumField value={stone.amountOverride !== "" ? stone.amountOverride : num(stone.weight) * num(stone.rate) ? String(+(num(stone.weight) * num(stone.rate)).toFixed(2)) : ""} onChange={(v) => patchItem(it.id, { stones: it.stones.map((x) => x.id === stone.id ? { ...x, amountOverride: v } : x) })} /> : null}
                            {field === "amountOverride" && it.stones.length > 1 ? <button type="button" title="Remove stone row" className="no-print px-1 text-neutral-400 hover:text-black" onClick={() => patchItem(it.id, { stones: it.stones.filter((x) => x.id !== stone.id) })}>×</button> : null}
                          </div>
                        ))}
                        {field === "amountOverride" ? <button type="button" className="no-print w-full border-t border-dashed border-neutral-300 py-1 text-[10px] text-neutral-600 hover:bg-neutral-100" onClick={() => patchItem(it.id, { stones: [...it.stones, blankStone()] })}>+ Stone</button> : null}
                      </td>
                    ))}

                    <td className={`${td} bg-neutral-50 px-1 py-1 text-right font-bold`}>{r.total ? `₹${money(r.total)}` : ""}</td>
                    <td className="no-print border-l border-neutral-300 text-center align-top">
                      <button
                        title="Remove item"
                        onClick={() =>
                          patch({ items: s.items.length > 1 ? s.items.filter((x) => x.id !== it.id) : [blankItem()] })
                        }
                        className="px-1 pt-1 text-neutral-400 hover:text-black"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
              {/* filler so the sheet keeps its look with few items */}
              {s.items.length < 3 && (
                <tr style={{ height: (3 - s.items.length) * 70 }}>
                  {Array.from({ length: 19 }).map((_, i) => (
                    <td key={i} className={td} />
                  ))}
                  <td className="no-print" />
                </tr>
              )}
            </tbody>

            <tfoot>
              <tr className="border-y border-neutral-400 bg-neutral-200 text-xs font-bold">
                <td colSpan={7} className="px-1 py-1" />
                <td className="px-1 py-1 text-right">{totals.fine ? fixed(totals.fine) : ""}</td>
                <td colSpan={7} />
                <td className="px-1 py-1 text-right">{totals.dWt ? fixed(totals.dWt) : ""}</td>
                <td colSpan={2} className="px-1 py-1 text-right">Sub Total</td>
                <td className="px-1 py-1 text-right">₹{money(totals.sub)}</td>
                <td className="no-print" />
              </tr>
            </tfoot>
          </table>

          <div className="h-6" />

          {/* ---------- OTHER CHARGES ---------- */}
          <div className="border-y border-black bg-neutral-300 py-0.5 text-center text-sm font-bold">OTHER CHARGES</div>
          <div className="grid grid-cols-[1fr_330px_110px] text-xs">
            <div className="bg-neutral-800" />
            <div className="border-x border-neutral-400 bg-neutral-800 py-1 text-center font-semibold text-white">Description</div>
            <div className="bg-neutral-800 py-1 text-center font-semibold text-white">Amt (₹)</div>

            {s.charges.map((c) => (
              <React.Fragment key={c.id}>
                <div className="no-print flex items-center justify-end pr-2">
                  <button
                    onClick={() => patch({ charges: s.charges.filter((x) => x.id !== c.id) })}
                    className="text-neutral-400 hover:text-black"
                    title="Remove charge"
                  >
                    ✕
                  </button>
                </div>
                <div className="hidden print:block" />
                <div className="border-x border-b border-neutral-300">
                  <Field value={c.description} placeholder="e.g. Hallmarking, Packing" onChange={(v) => patchCharge(c.id, { description: v })} />
                </div>
                <div className="border-b border-neutral-300">
                  <NumField value={c.amount} onChange={(v) => patchCharge(c.id, { amount: v })} />
                </div>
              </React.Fragment>
            ))}

            <div className="no-print p-1">
              <button
                onClick={() => patch({ charges: [...s.charges, { id: uid(), description: "", amount: "" }] })}
                className="rounded border border-neutral-400 px-2 py-0.5 text-[11px] text-neutral-700 hover:bg-neutral-100"
              >
                + Add charge
              </button>
            </div>
            <div className="no-print" />
            <div className="no-print" />

            <div className="col-start-2 border-x border-t border-neutral-300 bg-neutral-100 px-2 py-1 text-right font-bold text-neutral-700">Sub Total</div>
            <div className="border-t border-neutral-300 bg-neutral-100 px-2 py-1 text-right">₹{money(totals.charges)}</div>

            <div className="col-start-2 bg-neutral-800 px-2 py-1.5 text-right text-sm font-bold text-white">Final Total</div>
            <div className="bg-neutral-800 px-2 py-1.5 text-right text-sm font-bold text-white">₹ {money(totals.final)}</div>
          </div>

          {/* ---------- Amount in words ---------- */}
          <div className="flex border-y border-black bg-neutral-300 px-1 py-1 text-[15px] font-bold">
            <span className="w-[370px] shrink-0">Amount in Words - :</span>
            <span>{amountInWords(totals.final)}</span>
          </div>

          {/* ---------- Declaration ---------- */}
          <div className="border-b border-black bg-neutral-300 px-1 py-0.5 text-sm font-bold">Declaration:</div>
          <textarea
            value={s.declaration}
            onChange={(e) => patch({ declaration: e.target.value })}
            placeholder="Enter declaration / terms…"
            rows={2}
            className="block w-full resize-none border-b border-neutral-300 bg-transparent px-2 py-1 text-xs outline-none focus:bg-neutral-100 print:border-0"
          />

          {/* ---------- Signatures ---------- */}
          <div className="grid h-36 grid-cols-2 border-t border-black">
            <div className="flex items-end justify-center border-r border-black pb-3 text-sm font-bold">Client Signature</div>
            <div className="flex items-end justify-center pb-3 text-sm font-bold">Authorized Signatory</div>
          </div>
        </div>
      </div>

      <p className="no-print mx-auto mt-3 max-w-[1400px] px-4 text-xs text-neutral-500">
        Draft auto-saves in this browser. Fine = Net Wt × karat purity unless you type a value over it. Making Amt = Making Rate × Net Wt unless you type
        a value over it. Clear an overridden field to go back to auto. Diamond Amt = Wt (ct) × Rate.
      </p>
    </div>
  );
}
