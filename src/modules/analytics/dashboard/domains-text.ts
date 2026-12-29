export const domainsText = {
  en: {
    title: "Domains", add: "Domain", placeholder: "go.example.com", save: "Add domain", remove: "Remove", cancel: "Cancel",
    intro: "Other domains that serve your short links. Every link works on all of them; anything else on them goes to {site}. Adding one here does not connect it: follow the steps below too.",
    question: "Remove {name}? Links published with it stop being served as short links, and links that used it go back to the main domain. Statistics are kept.",
    how: "How to connect a domain",
    cases: [
      ["A. A domain you are not using (bought anywhere)", [
        "In Hostinger: Websites → {site} → Domains → Add parked domain.",
        "In the domain's DNS, delete the A and AAAA records of @ and the A or CNAME records of www.",
        "Create A records for @ and www with the IP address Hostinger shows.",
        "Turn off any forwarding or parking page at your provider, and remove CAA records.",
        "Wait for the SSL certificate (automatic; it can take a few hours), then add the domain here.",
      ]],
      ["B. A domain that already has a website on another hosting", [
        "Leave its DNS as it is, and do not add it here. Redirect one path to your links instead; the clicks are counted.",
        "Apache or cPanel (.htaccess): RedirectMatch 302 ^/r/(.*)$ {url}/$1",
        "Nginx: location ~ ^/r/(.*)$ { return 302 {url}/$1$is_args$args; }",
        "WordPress, Cloudflare or others: an equivalent redirect rule that keeps the end of the address.",
      ]],
      ["C. With Cloudflare", ["Keep the records as DNS only until SSL is active; then the proxy may be turned on with SSL mode Full."]],
      ["D. A domain that receives email", ["Do not change the nameservers, and leave the MX and TXT records as they are. If you do change nameservers on any domain, turn DNSSEC off first."]],
    ] as [string, string[]][],
  },
  es: {
    title: "Dominios", add: "Dominio", placeholder: "go.ejemplo.com", save: "Añadir dominio", remove: "Quitar", cancel: "Cancelar",
    intro: "Otros dominios que sirven tus enlaces cortos. Todos los enlaces funcionan en todos ellos; cualquier otra cosa en esos dominios va a {site}. Añadirlo aquí no lo conecta: sigue además los pasos de abajo.",
    question: "¿Quitar {name}? Los enlaces publicados con él dejan de servirse como enlaces cortos, y los que lo usaban vuelven al dominio principal. Las estadísticas se conservan.",
    how: "Cómo conectar un dominio",
    cases: [
      ["A. Un dominio que no estás usando (comprado donde sea)", [
        "En Hostinger: Websites → {site} → Domains → Add parked domain.",
        "En el DNS del dominio, borra los registros A y AAAA de @ y los A o CNAME de www.",
        "Crea registros A para @ y www con la IP que muestre Hostinger.",
        "Desactiva cualquier reenvío o página de aparcado del proveedor, y quita los registros CAA.",
        "Espera el certificado SSL (automático; puede tardar unas horas) y añade aquí el dominio.",
      ]],
      ["B. Un dominio que ya tiene web en otro hosting", [
        "Deja su DNS como está y no lo añadas aquí. Redirige una ruta a tus enlaces; los clics se cuentan.",
        "Apache o cPanel (.htaccess): RedirectMatch 302 ^/r/(.*)$ {url}/$1",
        "Nginx: location ~ ^/r/(.*)$ { return 302 {url}/$1$is_args$args; }",
        "WordPress, Cloudflare u otros: una regla de redirección equivalente que conserve el final de la dirección.",
      ]],
      ["C. Con Cloudflare", ["Deja los registros en DNS only hasta que el SSL esté activo; después puedes activar el proxy con el modo SSL Full."]],
      ["D. Un dominio que recibe correo", ["No cambies los nameservers y deja los registros MX y TXT como están. Si cambias los nameservers de cualquier dominio, desactiva antes DNSSEC."]],
    ] as [string, string[]][],
  },
};
