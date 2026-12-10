"use client";

import { useState, type FormEvent } from "react";

// Pendiente: conectar a un servicio de correo (Resend, Formspree, etc.).
export function ContactForm() {
  const [msg, setMsg] = useState("");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
      setMsg("Escribe tu nombre y un correo válido.");
      return;
    }
    setMsg(`Gracias, ${name}. Esta es una propuesta de diseño: el formulario todavía no envía mensajes.`);
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="row2">
        <label>
          Nombre
          <input id="f-name" name="name" required autoComplete="name" />
        </label>
        <label>
          Correo
          <input id="f-mail" name="email" type="email" required autoComplete="email" />
        </label>
      </div>
      <label>
        ¿Qué necesitas?
        <select id="f-type" name="type" defaultValue="Consultoría y diagnóstico">
          <option>Consultoría y diagnóstico</option>
          <option>Desarrollo a la medida</option>
          <option>Diseño de producto</option>
          <option>Acompañamiento y mantenimiento</option>
          <option>Aún no lo sé</option>
        </select>
      </label>
      <label>
        Cuéntanos un poco
        <textarea
          id="f-msg"
          name="msg"
          placeholder="Qué quieres lograr, qué tienes hoy y para cuándo lo necesitas."
        />
      </label>
      <button className="btn" type="submit">Enviar mensaje</button>
      <p className={msg ? "ok show" : "ok"} role="status">{msg}</p>
    </form>
  );
}
