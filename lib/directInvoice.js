export function subscriptionInvoiceDetails(invoice, money) {
  const taxes = invoice.total_taxes || invoice.total_tax_amounts;
  const tax = taxes?.reduce((sum, entry) => sum + entry.amount, 0) ?? invoice.tax;
  const metadata = invoice.parent?.subscription_details?.metadata ||
    invoice.subscription_details?.metadata || invoice.metadata;
  return {
    number: invoice.number || invoice.id,
    name: invoice.customer_name || "Customer",
    email: invoice.customer_email || "",
    date: new Date((invoice.status_transitions?.paid_at || invoice.created) * 1000)
      .toISOString().slice(0, 10),
    item: invoice.lines?.data?.[0]?.description || metadata?.planName || "QORLIQ CV subscription",
    amount: money(invoice.amount_paid, invoice.currency),
    tax: tax > 0 ? money(tax, invoice.currency) : undefined,
    reference: invoice.id,
  };
}

// One-page PDF for the direct GBP PaymentIntents in this checkout.
// No Stripe invoice is created and no second payment is collected.
export function directInvoice({number, name, email, item, amount, date, reference, tax}) {
  const ascii = s => String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^ -~]/g,"?").replace(/[()\\]/g, c => "\\" + c);
  const navy = "0.024 0.09 0.278", mint = "0.384 0.91 0.812";
  const parts = [];
  const box = (x,y,w,h,color) => parts.push(color+" rg "+[x,y,w,h].join(" ")+" re f");
  function label(x,y,t,size=12,color=navy,bold=false) {
    parts.push("BT "+color+" rg /"+(bold?"B":"R")+" "+size+" Tf "+x+" "+y+
      " Td ("+ascii(t)+") Tj ET");
  }
  box(0,735,595,107,navy);
  label(42,780,"QORLIQ",23,"1 1 1",true);
  label(154,780,"CV",23,mint,true);
  label(425,782,"PAID INVOICE",16,"1 1 1",true);
  label(42,683,"Invoice number",11);
  label(42,661,number,13,navy,true);
  label(405,683,"Paid on (UTC)",11);
  label(405,661,date,12,navy,true);
  label(42,603,"BILLED TO",10,navy,true);
  label(42,578,/[^\x20-\x7e]/.test(name) ? "QORLIQ customer" : name.slice(0,55),14);
  label(42,555,email.slice(0,78),10);
  box(42,465,511,38,"0.92 0.96 0.98");
  label(54,479,"DESCRIPTION",10,navy,true);
  label(419,479,"PAID",10,navy,true);
  label(54,435,item.slice(0,46),12);
  label(419,435,amount,12);
  if (tax) label(54,391,"Tax included: "+tax,11);
  box(42,300,511,54,mint);
  label(54,320,"Total paid",15,navy,true);
  label(419,320,amount,14,navy,true);
  label(42,244,"Payment reference",11,navy,true);
  label(42,221,reference,11);
  label(42,113,"Paid in full. No further payment is required.",12);
  label(42,72,"QORLIQ CV",12,navy,true);
  const stream = parts.join("\n")+"\n";
  const objs=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /R 5 0 R /B 6 0 R >> >> >>",
    "<< /Length "+stream.length+" >>\nstream\n"+stream+"endstream",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"];
  let pdf="%PDF-1.4\n", xref="xref\n0 7\n0000000000 65535 f \n";
  objs.forEach((obj,i)=>{
    xref+=String(pdf.length).padStart(10,"0")+" 00000 n \n";
    pdf+=(i+1)+" 0 obj\n"+obj+"\nendobj\n";
  });
  return Buffer.from(pdf+xref+"trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n"+pdf.length+"\n%%EOF\n","ascii");
}
