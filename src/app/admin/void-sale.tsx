"use client";

import { Ban } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { saleVoidReasonMaxLength } from "@/lib/admin-sales";
import { stockLabel } from "@/lib/catalog-fields";
import type { CatalogSaleEntry } from "@/lib/supabase/database";
import { voidSale } from "./actions";
import styles from "./admin.module.css";

type SaleToVoid = Pick<CatalogSaleEntry, "request_id" | "product_name" | "quantity" | "status">;

function VoidDialog({ sale, onClose }: { sale: SaleToVoid; onClose: (completed: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [reason, setReason] = useState("");
  const [result, action, busy] = useActionState(async (_state: { error: string } | null, form: FormData) => {
    try {
      const result = await voidSale(sale.request_id, form);
      if (!result) close(true);
      return result;
    } catch {
      return { error: "No se pudo confirmar la anulación. Consulta el historial o vuelve a intentar." };
    }
  }, null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    cancel.current?.focus();
    return () => element?.close();
  }, []);

  function close(completed: boolean) {
    dialog.current?.close();
    onClose(completed);
  }

  return (
    <dialog ref={dialog} className={styles.deleteDialog} aria-labelledby="void-sale-title" aria-describedby="void-sale-description"
      onCancel={(event) => { event.preventDefault(); if (!busy) close(false); }}>
      <h2 id="void-sale-title">Anular venta</h2>
      <p id="void-sale-description">El inventario recuperará <strong>{stockLabel(sale.quantity)}</strong> de <strong>{sale.product_name}</strong>. La venta quedará en el historial.</p>
      <form action={action} className={styles.form}>
        <label>Motivo de anulación
          <textarea name="reason" rows={3} maxLength={saleVoidReasonMaxLength} required readOnly={busy} value={reason}
            onChange={(event) => setReason(event.target.value)} />
        </label>
        {result && <p className={styles.error} role="alert">{result.error}</p>}
        <div className={styles.dialogActions}>
          <button ref={cancel} type="button" className={styles.secondary} onClick={() => close(false)} disabled={busy}>Cancelar</button>
          <button type="submit" className={styles.primary} disabled={busy || !reason.trim()}>
            <Ban size={16} aria-hidden="true" /> {busy ? "Anulando…" : "Confirmar anulación"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function VoidSale({ sale }: { sale: SaleToVoid }) {
  const [open, setOpen] = useState(false);
  const [completed, setCompleted] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const notice = useRef<HTMLSpanElement>(null);

  useEffect(() => { if (completed) notice.current?.focus(); }, [completed]);

  return (
    <>
      {completed ? <span ref={notice} tabIndex={-1} role="status" className={styles.muted}>Stock repuesto.</span>
        : sale.status === "confirmed" ? (
          <button ref={trigger} type="button" className={`${styles.secondary} ${styles.saleVoidButton}`}
            aria-label={`Anular venta de ${sale.product_name}`} onClick={() => setOpen(true)}>
            <Ban size={16} aria-hidden="true" /> Anular venta
          </button>
        ) : <span aria-hidden="true">—</span>}
      {open && <VoidDialog sale={sale} onClose={(success) => {
        setOpen(false);
        if (success) setCompleted(true);
        else trigger.current?.focus();
      }} />}
    </>
  );
}
