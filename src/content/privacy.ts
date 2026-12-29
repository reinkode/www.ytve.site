import type { Locale } from "@/i18n/config";

type Section = { title: string; paragraphs: string[] };
type Privacy = {
  title: string;
  link: string;
  back: string;
  updated: string;
  controller: (name: string) => string;
  contactEmail: (email: string) => string;
  contactChannel: string;
  sections: Section[];
};

/** Update this text whenever the site starts collecting or sharing something new. */
export const privacy: Record<Locale, Privacy> = {
  en: {
    title: "Privacy policy",
    link: "Privacy",
    back: "Back to home",
    updated: "Last updated: 29 December 2026",
    controller: (name) => `${name} is responsible for the personal data collected on this website.`,
    contactEmail: (email) => `To ask about your data or have it deleted, write to ${email}.`,
    contactChannel: "To ask about your data or have it deleted, get in touch through the YouTube channel. Do not post personal details in public comments.",
    sections: [
      { title: "What we collect", paragraphs: ["If you send the contact form: your name, your email address, your message (optional) and the language of the page.", "Like any website, our server receives technical data such as your IP address. The form uses it for a few minutes to limit abuse."] },
      { title: "Why we use it", paragraphs: ["To reply to you and contact you about our services. We do this only with the consent you give in the form, and you can withdraw it at any time.", "We do not sell your data."] },
      { title: "Who processes it", paragraphs: ["Brevo stores the contacts and messages (our email and CRM tool). Hostinger hosts the website.", "Video thumbnails are loaded from YouTube (Google), which receives your IP address when the page loads. The video player is only loaded when you press play, and Google's privacy policy then applies.", "These providers may process data outside your country."] },
      { title: "Statistics", paragraphs: ["We count visits and clicks with our own tool: page, referring site, the parameters in the address (such as campaign tags), device and browser type, language and your IP address (and the approximate country and city it belongs to), which we use to know where visits come from and to detect abuse. It uses no cookies. Some of our short links add a click identifier to the address of the website they lead to; if that website reports a purchase or sign-up with it, we record it with the click. These records are kept until we delete them; you can ask us to delete yours. Attempts to open our private area are also logged with the IP address for 90 days, for security."] },
      { title: "Questionnaires", paragraphs: ["If you answer one of our questionnaires, we store your details (name, email, Instagram handle and, if you give them, phone and YouTube channel) and your answers, to prepare your call and contact you, with the consent you give there. They are also saved in Brevo, our email and CRM tool. The booking calendar at the end is provided by Cal.com: your name, email, phone if given, and your answers (including your Instagram handle and YouTube channel) are passed to it to fill in the booking."] },
      { title: "Cookies", paragraphs: ["This site sets one cookie, \"lang\", only when you pick a language. It remembers your choice for one year. We do not use analytics or advertising cookies; the private dashboard uses a session cookie for the site owner only."] },
      { title: "How long we keep it", paragraphs: ["Until it is no longer needed to deal with your request, or until you ask us to delete it."] },
      { title: "Your rights", paragraphs: ["You can ask to see, correct or delete your data, object to its use or withdraw your consent. You can also complain to the data protection authority where you live."] },
    ],
  },
  es: {
    title: "Política de privacidad",
    link: "Privacidad",
    back: "Volver al inicio",
    updated: "Última actualización: 29 de diciembre de 2026",
    controller: (name) => `${name} es responsable de los datos personales que se recogen en esta web.`,
    contactEmail: (email) => `Para consultar o borrar tus datos, escribe a ${email}.`,
    contactChannel: "Para consultar o borrar tus datos, contáctanos a través del canal de YouTube. No publiques datos personales en comentarios públicos.",
    sections: [
      { title: "Qué datos recogemos", paragraphs: ["Si envías el formulario de contacto: tu nombre, tu correo, tu mensaje (opcional) y el idioma de la página.", "Como cualquier web, nuestro servidor recibe datos técnicos como tu dirección IP. El formulario la usa durante unos minutos para evitar abusos."] },
      { title: "Para qué los usamos", paragraphs: ["Para responderte y contactarte sobre nuestros servicios. Lo hacemos solo con el consentimiento que das en el formulario, y puedes retirarlo cuando quieras.", "No vendemos tus datos."] },
      { title: "Quién los trata", paragraphs: ["Brevo guarda los contactos y mensajes (nuestra herramienta de correo y CRM). Hostinger aloja la web.", "Las miniaturas de los videos se cargan desde YouTube (Google), que recibe tu dirección IP al cargar la página. El reproductor solo se carga cuando pulsas reproducir, y entonces se aplica la política de privacidad de Google.", "Estos proveedores pueden tratar datos fuera de tu país."] },
      { title: "Estadísticas", paragraphs: ["Contamos visitas y clics con nuestra propia herramienta: página, sitio de procedencia, los parámetros de la dirección (como las etiquetas de campaña), tipo de dispositivo y navegador, idioma y tu dirección IP (y el país y la ciudad aproximados a los que corresponde), que usamos para saber desde dónde llegan las visitas y detectar abusos. No usa cookies. Algunos de nuestros enlaces cortos añaden un identificador de clic a la dirección de la web de destino; si esa web informa con él de una compra o un registro, lo anotamos junto al clic. Estos registros se conservan hasta que los borramos; puedes pedirnos que borremos los tuyos. Los intentos de entrar en nuestra zona privada también se registran con la dirección IP durante 90 días, por seguridad."] },
      { title: "Cuestionarios", paragraphs: ["Si respondes uno de nuestros cuestionarios, guardamos tus datos (nombre, correo, usuario de Instagram y, si los das, teléfono y canal de YouTube) y tus respuestas, para preparar tu llamada y contactarte, con el consentimiento que das allí. También se guardan en Brevo, nuestra herramienta de correo y CRM. El calendario de reservas del final es de Cal.com: le pasamos tu nombre, correo, teléfono si lo das y tus respuestas (incluidos tu usuario de Instagram y tu canal de YouTube) para rellenar la reserva."] },
      { title: "Cookies", paragraphs: ["Esta web guarda una sola cookie, \"lang\", únicamente cuando eliges un idioma. Recuerda tu elección durante un año. No usamos cookies de analítica ni de publicidad; el panel privado usa una cookie de sesión solo para el propietario de la web."] },
      { title: "Cuánto tiempo los guardamos", paragraphs: ["Hasta que dejen de ser necesarios para atender tu solicitud, o hasta que pidas que los borremos."] },
      { title: "Tus derechos", paragraphs: ["Puedes pedir ver, corregir o borrar tus datos, oponerte a su uso o retirar tu consentimiento. También puedes reclamar ante la autoridad de protección de datos de donde vives."] },
    ],
  },
};
