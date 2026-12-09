"use client";

import { useState, type FormEvent } from "react";
import { storeBrand, whatsappLink } from "@/lib/store";
import { WhatsAppIcon } from "./whatsapp-icon";

export function ContactForm() {
  const [submittedLink, setSubmittedLink] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!name || !message) return;

    const link = whatsappLink([`Hola, ${storeBrand.wordmark}. Soy ${name}.`, message, ...(phone ? [`Mi celular: ${phone}`] : [])].join("\n"));
    setSubmittedLink(link);
    window.open(link, "_blank", "noopener,noreferrer");
  }

  return (
    <form className="contact-form" method="post" onSubmit={submit} onChange={() => setSubmittedLink("")}>
      <h2>Envíanos un mensaje</h2>
      <div className="form-columns">
        <label className="form-field">Nombre completo
          <input name="name" autoComplete="name" placeholder="Tu nombre" required pattern=".*\S.*" maxLength={100} />
        </label>
        <label className="form-field">Celular (opcional)
          <input type="tel" name="phone" autoComplete="tel" placeholder="999 999 999" maxLength={30} />
        </label>
      </div>
      <label className="form-field">¿En qué podemos ayudarte?
        <textarea name="message" rows={5} placeholder="Busco un repuesto para…" required maxLength={1000} />
      </label>
      <button className="button button--red" type="submit" aria-label="Abrir chat por WhatsApp">
        <WhatsAppIcon size={19} /> Abrir chat
      </button>
      {submittedLink && (
        <p className="contact-status" role="status">
          <a className="inline-link" href={submittedLink} aria-label="Volver a abrir el chat por WhatsApp" target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={18} /> Volver a abrir el chat
          </a>
        </p>
      )}
    </form>
  );
}
