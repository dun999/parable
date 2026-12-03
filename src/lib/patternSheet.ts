/**
 * Printable cutting sheet (HTML). Every interpolated value is escaped: names, materials
 * and instructions come from the AI or from the client and must never become markup.
 */

export interface SheetComponent {
  name: string;
  material: string;
  dimensions: string;
  cuttingInstructions: string;
  quantity: number;
}

export interface SheetStep {
  stepNumber: number;
  title: string;
  description: string;
  tips?: string[];
}

export interface PatternSheetInput {
  costumeName: string;
  components: SheetComponent[];
  assemblySteps: SheetStep[];
  wasteDivertedKg: number;
  safetyNotes?: string[];
  /** Costume (default) or knick-knack; only changes the wording. */
  kind?: "costume" | "knickknack";
}

export function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function patternFileName(costumeName: string): string {
  const slug = costumeName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "costume";
  return `${slug}-pattern.html`;
}

export function patternSheetHtml({ costumeName, components, assemblySteps, wasteDivertedKg, safetyNotes = [], kind = "costume" }: PatternSheetInput): string {
  const e = escapeHtml;
  // knick-knacks can be everyday pieces, so only costumes are called Halloween ones
  const noun = kind === "knickknack" ? "knick-knack" : "costume";
  const what = kind === "knickknack" ? "knick-knack" : "Halloween costume";
  const componentRows = components
    .map(
      (c, i) => `
    <div class="component">
      <h3>${i + 1}. ${e(c.name)}${c.quantity > 1 ? ` <span class="qty">×${e(c.quantity)}</span>` : ""}</h3>
      <table>
        <tr><td><strong>Material:</strong></td><td>${e(c.material)}</td></tr>
        <tr><td><strong>Dimensions:</strong></td><td>${e(c.dimensions)}</td></tr>
        <tr><td><strong>Quantity:</strong></td><td>${e(c.quantity)}</td></tr>
      </table>
      <div class="instructions">
        <strong>Cutting instructions:</strong>
        <p>${e(c.cuttingInstructions)}</p>
      </div>
      <div class="pattern-box" role="img" aria-label="${e(c.name)} cut pattern">
        <div class="pattern-label">${e(c.name)}<br/><span>${e(c.dimensions)}</span></div>
      </div>
    </div>
  `
    )
    .join("");

  const stepsHtml = assemblySteps
    .map(
      (s) => `
    <div class="step">
      <div class="step-num">${e(s.stepNumber)}</div>
      <div class="step-content">
        <strong>${e(s.title)}</strong>
        <p>${e(s.description)}</p>
        ${s.tips?.length ? `<ul>${s.tips.map((t) => `<li>${e(t)}</li>`).join("")}</ul>` : ""}
      </div>
    </div>
  `
    )
    .join("");

  const safetyHtml = safetyNotes.length
    ? `<h2>Safety</h2><ul class="safety">${safetyNotes.map((n) => `<li>${e(n)}</li>`).join("")}</ul>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${e(costumeName)} — Parable Pattern Sheet</title>
<style>
  @media print { body { margin: 0; } .no-print { display: none; } }
  * { box-sizing: border-box; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #1a1a1a; background: #fff; max-width: 800px; margin: 0 auto; padding: 20px; }
  h1 { font-size: 30px; border-bottom: 3px solid #b85a20; padding-bottom: 10px; margin-bottom: 4px; }
  h2 { font-size: 20px; color: #8f4416; margin-top: 32px; }
  h3 { font-size: 16px; margin-bottom: 8px; }
  .qty { color: #6b7280; font-weight: 400; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 24px; }
  .eco-badge { background: #eef1e6; color: #3f5a2a; padding: 6px 12px; border-radius: 20px; font: 600 13px Arial, sans-serif; white-space: nowrap; }
  .component { border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 16px; break-inside: avoid; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0; font-family: Arial, sans-serif; }
  td { padding: 4px 8px; font-size: 14px; }
  td:first-child { width: 140px; color: #6b7280; }
  .instructions { background: #fafafa; border-left: 3px solid #b85a20; padding: 10px; margin: 10px 0; font-size: 14px; }
  .pattern-box { border: 2px dashed #d1d5db; border-radius: 4px; height: 180px; display: flex; align-items: center; justify-content: center; margin: 12px 0; background: #f9fafb; }
  .pattern-label { text-align: center; font-size: 15px; font-weight: 600; color: #374151; }
  .pattern-label span { display: block; font-size: 12px; color: #9ca3af; font-weight: 400; margin-top: 4px; }
  .step { display: flex; gap: 12px; margin-bottom: 16px; break-inside: avoid; }
  .step-num { flex-shrink: 0; width: 28px; height: 28px; background: #b85a20; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font: 700 13px Arial, sans-serif; }
  .step-content { flex: 1; font-size: 14px; }
  .step-content strong { display: block; margin-bottom: 4px; }
  ul { margin: 8px 0 0 0; padding-left: 20px; }
  li { font-size: 13px; color: #4b5563; margin-bottom: 4px; }
  .safety li { font-size: 14px; color: #92400e; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #9ca3af; text-align: center; }
  .print-btn { background: #b85a20; color: white; border: none; padding: 10px 24px; border-radius: 999px; font: 600 15px Arial, sans-serif; cursor: pointer; margin-bottom: 24px; }
</style>
</head>
<body>
<button class="print-btn no-print" onclick="window.print()">Print pattern sheet</button>

<div class="header">
  <div>
    <h1>${e(costumeName)}</h1>
    <p style="color:#6b7280;font-size:14px;margin-top:6px;">A recycled ${what}, designed with Parable</p>
  </div>
  <div class="eco-badge">${e(wasteDivertedKg.toFixed(2))} kg kept from landfill</div>
</div>

<h2>Cutting list</h2>
<p style="font-size:13px;color:#6b7280;margin-bottom:16px;">Print at 100% scale. Mark each piece on your material before you cut.</p>
${componentRows}

<h2>Assembly</h2>
${stepsHtml}
${safetyHtml}

<div class="footer">
  <p>Generated by Parable · useparable.xyz</p>
  <p>Every material in this ${noun} comes from a household recycling bin.</p>
</div>
</body>
</html>`;
}
