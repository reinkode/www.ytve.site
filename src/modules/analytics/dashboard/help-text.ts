// Texts of the "i" boxes. Each one: title, how it works, what can happen, how to use it.
import type { Locale } from "../config";

type Entry = [title: string, works: string, happens: string, use: string];

export const helpHeadings: Record<Locale, { open: string; close: string; parts: [string, string, string] }> = {
  en: { open: "How it works", close: "Close", parts: ["How it works", "What can happen", "How to use it"] },
  es: { open: "Cómo funciona", close: "Cerrar", parts: ["Cómo funciona", "Qué puede suceder", "Cómo usarlo"] },
};

/** Headings of the boxes that explain a field. */
export const fieldHeadings: Record<Locale, [string, string, string]> = {
  en: ["What goes here", "How to write it", "Examples"],
  es: ["Qué va aquí", "Cómo se escribe", "Ejemplos"],
};

const topics = {
  utm_source: {
    en: ["utm_source", "The place the click comes from: the platform, website or list.", "Write only the value, without “utm_…=” or “?”. Use lowercase, no accents, and - or _ instead of spaces: analytics tools count “YouTube” and “youtube” as two different values. Empty keeps the link’s own value.", "youtube · instagram · tiktok · newsletter · whatsapp"],
    es: ["utm_source", "El lugar de donde llega el clic: la plataforma, web o lista.", "Escribe solo el valor, sin «utm_…=» ni «?». En minúsculas, sin acentos y con - o _ en vez de espacios: las herramientas de analítica cuentan «YouTube» y «youtube» como dos distintos. Vacío deja el valor del enlace.", "youtube · instagram · tiktok · boletin · whatsapp"],
  },
  utm_medium: {
    en: ["utm_medium", "The kind of channel or format that carries the link.", "Write only the value, without “utm_…=” or “?”. Use lowercase, no accents, and - or _ instead of spaces: analytics tools count “YouTube” and “youtube” as two different values. Empty keeps the link’s own value.", "video · short · bio · story · email · cpc (paid ads)"],
    es: ["utm_medium", "El tipo de canal o formato que lleva el enlace.", "Escribe solo el valor, sin «utm_…=» ni «?». En minúsculas, sin acentos y con - o _ en vez de espacios: las herramientas de analítica cuentan «YouTube» y «youtube» como dos distintos. Vacío deja el valor del enlace.", "video · short · bio · historia · email · cpc (anuncios de pago)"],
  },
  utm_campaign: {
    en: ["utm_campaign", "The name of the promotion or goal these clicks belong to. Use the same one in every place of that campaign.", "Write only the value, without “utm_…=” or “?”. Use lowercase, no accents, and - or _ instead of spaces: analytics tools count “YouTube” and “youtube” as two different values. Empty keeps the link’s own value.", "strategies_january · course_launch · black-friday-2027"],
    es: ["utm_campaign", "El nombre de la promoción u objetivo al que pertenecen esos clics. Usa el mismo en todos los sitios de esa campaña.", "Escribe solo el valor, sin «utm_…=» ni «?». En minúsculas, sin acentos y con - o _ en vez de espacios: las herramientas de analítica cuentan «YouTube» y «youtube» como dos distintos. Vacío deja el valor del enlace.", "estrategias_enero · lanzamiento_curso · black-friday-2027"],
  },
  utm_term: {
    en: ["utm_term", "The paid search word or audience that brought the click. Only useful with ads; otherwise leave it empty.", "Write only the value, without “utm_…=” or “?”. Use lowercase, no accents, and - or _ instead of spaces: analytics tools count “YouTube” and “youtube” as two different values. Empty keeps the link’s own value.", "faceless-channel · earn-on-youtube · beginners"],
    es: ["utm_term", "La palabra de búsqueda pagada o el público que trajo el clic. Solo sirve con anuncios; si no, déjalo vacío.", "Escribe solo el valor, sin «utm_…=» ni «?». En minúsculas, sin acentos y con - o _ en vez de espacios: las herramientas de analítica cuentan «YouTube» y «youtube» como dos distintos. Vacío deja el valor del enlace.", "canal-sin-rostro · ganar-en-youtube · principiantes"],
  },
  utm_content: {
    en: ["utm_content", "What tells apart two links that share everything else: the position, button or version.", "Write only the value, without “utm_…=” or “?”. Use lowercase, no accents, and - or _ instead of spaces: analytics tools count “YouTube” and “youtube” as two different values. Empty keeps the link’s own value.", "description · pinned-comment · blue-button · video-12"],
    es: ["utm_content", "Lo que distingue dos enlaces iguales en todo lo demás: la posición, el botón o la versión.", "Escribe solo el valor, sin «utm_…=» ni «?». En minúsculas, sin acentos y con - o _ en vez de espacios: las herramientas de analítica cuentan «YouTube» y «youtube» como dos distintos. Vacío deja el valor del enlace.", "descripcion · comentario-fijado · boton-azul · video-12"],
  },
  stats: {
    en: ["Stats", "Counts the visits to the website’s pages and what visitors do there. Your own visits and known robots are left out.", "Figures can be lower than those of other tools: robots are not counted, and someone who blocks scripts is not seen. A visitor is only recognised within one day.", "Choose a period, then click an address, source or tag to see only that. The buttons at the top show or hide IP addresses, robots and short link clicks."],
    es: ["Estadísticas", "Cuenta las visitas a las páginas de la web y lo que hacen allí. No cuentan tus propias visitas ni los robots conocidos.", "Las cifras pueden ser menores que en otras herramientas: los robots no cuentan y quien bloquea scripts no se ve. A un visitante solo se le reconoce dentro del mismo día.", "Elige un periodo y pulsa una dirección, fuente o etiqueta para ver solo eso. Los botones de arriba muestran u ocultan IP, robots y clics de enlaces cortos."],
  },
  links: {
    en: ["Links", "Short addresses of your own that send people to another page. Each click is counted and the visitor is redirected.", "A paused, expired or used-up link sends people to its fallback page, or to your home page, and is not counted. Deleting a link breaks it wherever it was published.", "Create a link, copy it and publish it. Open its statistics to see who clicked and from where."],
    es: ["Enlaces", "Direcciones cortas tuyas que llevan a otra página. Cada clic se cuenta y el visitante es redirigido.", "Un enlace pausado, caducado o agotado lleva a su página alternativa, o a tu inicio, y no se cuenta. Al borrar un enlace deja de funcionar donde estuviera publicado.", "Crea un enlace, cópialo y publícalo. Abre sus estadísticas para ver quién hizo clic y desde dónde."],
  },
  domains: {
    en: ["Domains", "Other domains or subdomains that open your short links. Every link works on all of them; anything else on them goes to your website.", "A domain stops showing whatever website it had. DNS changes can take up to 24 hours, and its certificate a few minutes.", "Add it, point its DNS here, activate it and check the connection. To keep a website that domain already has, redirect a path instead."],
    es: ["Dominios", "Otros dominios o subdominios que abren tus enlaces cortos. Todos los enlaces funcionan en todos; cualquier otra cosa en ellos va a tu web.", "El dominio deja de mostrar la web que tuviera. Los cambios de DNS pueden tardar hasta 24 horas y el certificado unos minutos.", "Añádelo, apunta su DNS aquí, actívalo y comprueba la conexión. Para conservar una web que ya tenga ese dominio, redirige una ruta."],
  },
  quizzes: {
    en: ["Quizzes", "Each quiz is a page of questions that ends with a lead. New ones start paused: only you can open them.", "Pausing closes it for everyone outside the dashboard. Deleting it also deletes its answers, and its address stops working.", "Create it, try it with Preview, make a short link or alias and press Play."],
    es: ["Cuestionarios", "Cada cuestionario es una página de preguntas que termina en un contacto. Los nuevos empiezan en pausa: solo tú puedes abrirlos.", "Al pausarlo queda cerrado para todos fuera del panel. Al borrarlo se borran también sus respuestas y su dirección deja de funcionar.", "Créalo, pruébalo con Vista previa, crea un enlace corto o alias y pulsa Activar."],
  },
  visits: {
    en: ["Your own visits", "This browser can be counted or left out. It is remembered in the browser itself.", "On another device or browser you are counted again until you choose the same there. Deleting statistics cannot be undone.", "Leave yourself out for real figures; count yourself only while testing that a link or page is recorded."],
    es: ["Tus propias visitas", "Este navegador puede contarse o quedar fuera. La elección se guarda en el propio navegador.", "En otro equipo o navegador vuelves a contar hasta que elijas lo mismo allí. Borrar estadísticas no se puede deshacer.", "Déjate fuera para tener cifras reales; cuéntate solo mientras pruebas que un enlace o página se registra."],
  },
  period: {
    en: ["Period", "Live is the last 30 minutes. Last 7, 30 and 90 days end today. All covers everything recorded. You can also type two dates.", "Robot records are only kept for 90 days. A report counts at most the latest 50,000 events, and typed dates cover at most 366 days.", "Press a button, or choose From and To and press Show dates. The choice is remembered until you close the browser."],
    es: ["Periodo", "En vivo son los últimos 30 minutos. Los de 7, 30 y 90 días terminan hoy. Todo abarca cuanto se ha guardado. También puedes escribir dos fechas.", "El registro de robots solo se guarda 90 días. Un informe cuenta como máximo los 50.000 eventos más recientes, y las fechas escritas abarcan 366 días.", "Pulsa un botón, o elige Desde y Hasta y pulsa Ver fechas. La elección se recuerda hasta que cierres el navegador."],
  },
  filter: {
    en: ["Filter by address", "Shows only the visits to one address of the website.", "With a filter, actions such as leads count the visitors who arrived that way. A mistyped address shows nothing.", "Write or pick an address and press Filter. Remove the filter to see everything again."],
    es: ["Filtrar por dirección", "Muestra solo las visitas a una dirección de la web.", "Con un filtro, acciones como los contactos cuentan a los visitantes que llegaron así. Una dirección mal escrita no muestra nada.", "Escribe o elige una dirección y pulsa Filtrar. Quita el filtro para volver a verlo todo."],
  },
  live: {
    en: ["Live", "Shows what happened in the last 30 minutes and updates by itself.", "It is empty when nobody visited, and your own visits only show if this browser is counted. If the connection drops it says so.", "Leave it open after publishing something to see the first visits arrive."],
    es: ["En vivo", "Muestra lo ocurrido en los últimos 30 minutos y se actualiza solo.", "Sale vacío si nadie ha entrado, y tus visitas solo aparecen si este navegador cuenta. Si se cae la conexión, lo avisa.", "Déjalo abierto tras publicar algo para ver llegar las primeras visitas."],
  },
  utm: {
    en: ["UTM tags", "Labels in the address that say where a visit came from. For short links, the link’s own tags win over the ones the visitor brings; different ones are added.", "Visits without tags do not appear here. Tags written differently (Youtube, youtube) count apart.", "Put them in the destination, in the link’s parameters or on each alias. Click a value to filter by it."],
    es: ["Etiquetas UTM", "Marcas en la dirección que dicen de dónde vino una visita. En los enlaces cortos, las del enlace mandan sobre las que traiga el visitante; las distintas se suman.", "Las visitas sin etiquetas no salen aquí. Escritas de forma distinta (Youtube, youtube) cuentan por separado.", "Ponlas en el destino, en los parámetros del enlace o en cada alias. Pulsa un valor para filtrar por él."],
  },
  otherParams: {
    en: ["Other parameters", "Any other name=value that arrived in the address, such as the click codes added by ad networks.", "Values that look personal or secret, such as an email or a token, are shown as hidden.", "Click a value to see only the visits that carried it."],
    es: ["Otros parámetros", "Cualquier otro nombre=valor que llegó en la dirección, como los códigos de clic que añaden las redes de anuncios.", "Los valores que parecen personales o secretos, como un correo o un token, salen ocultos.", "Pulsa un valor para ver solo las visitas que lo traían."],
  },
  linkForm: {
    en: ["Link form", "The short name is what you share; the destination is where it leads. Tabs add parameters, phone destinations, expiry, redirect type and conversions.", "Changing or removing a name breaks it where it was published, unless you keep it as an alias. A 301 redirect may be remembered by browsers.", "Fill in the destination, choose a name, add aliases with their own UTM tags if you like, and save (Ctrl+S)."],
    es: ["Formulario del enlace", "El nombre corto es lo que compartes; el destino, adonde lleva. Las pestañas añaden parámetros, destinos para móviles, caducidad, tipo de redirección y conversiones.", "Cambiar o quitar un nombre lo rompe donde esté publicado, salvo que lo dejes como alias. Los navegadores pueden recordar una redirección 301.", "Escribe el destino, elige un nombre, añade alias con sus propios UTM si quieres y guarda (Ctrl+S)."],
  },
  linkList: {
    en: ["Your links", "Every link with its state and the clicks of the chosen period.", "Pause can be undone. Reset erases its counted clicks and Delete removes it for good.", "Search or sort the list, copy or get a QR code, and open Stats, Edit or Duplicate on each one."],
    es: ["Tus enlaces", "Cada enlace con su estado y los clics del periodo elegido.", "Pausar se puede deshacer. Reiniciar borra sus clics contados y Borrar lo elimina para siempre.", "Busca u ordena la lista, copia o saca un código QR, y en cada uno abre Estadísticas, Editar o Duplicar."],
  },
  linkStats: {
    en: ["Link statistics", "Figures for all your links, or for the one you choose.", "Robots such as link previews are redirected but not counted as clicks. Clicks are counted from the moment the link exists.", "Press Stats on a link to see only that one, and pick a period above."],
    es: ["Estadísticas de enlaces", "Cifras de todos tus enlaces, o del que elijas.", "Los robots, como las vistas previas, se redirigen pero no cuentan como clic. Los clics se cuentan desde que existe el enlace.", "Pulsa Estadísticas en un enlace para ver solo ese, y elige un periodo arriba."],
  },
  clickStream: {
    en: ["Latest clicks", "One line per click, newest first, with its place, device and source.", "Only the latest 500 are listed. IP addresses stay hidden unless you show them, and the place is approximate.", "Use the buttons to show robots or IP addresses, and click a value to filter."],
    es: ["Últimos clics", "Una línea por clic, del más reciente al más antiguo, con su lugar, dispositivo y origen.", "Solo se listan los últimos 500. Las IP quedan ocultas salvo que las muestres, y el lugar es aproximado.", "Usa los botones para ver robots o IP, y pulsa un valor para filtrar."],
  },
  conversions: {
    en: ["Conversions", "Actions done after a click: on this website by themselves, on another one if you add the code there.", "Without the code, nothing from another website can be known. A visitor is matched to a click of the same day.", "Turn on conversion tracking in the link and, for another website, copy the code it gives you."],
    es: ["Conversiones", "Acciones hechas después de un clic: en esta web solas, y en otra si pones allí el código.", "Sin el código no se puede saber nada de otra web. Un visitante se asocia a un clic del mismo día.", "Activa la medición en el enlace y, si es otra web, copia el código que te da."],
  },
  compare: {
    en: ["Comparison", "Puts up to four links, or names of a link, side by side for the chosen period: totals and clicks per day.", "A name only counts the clicks that came through it; older clicks count under the main name. Robots are left out.", "Pick two or more and press Compare. On a link with aliases, “Compare its names” fills them in."],
    es: ["Comparación", "Pone hasta cuatro enlaces, o nombres de un enlace, lado a lado en el periodo elegido: totales y clics por día.", "Un nombre solo cuenta los clics que llegaron por él; los antiguos cuentan en el principal. Los robots no cuentan.", "Elige dos o más y pulsa Comparar. En un enlace con alias, «Comparar sus nombres» los rellena."],
  },
  addDomain: {
    en: ["Add a domain", "Registers a domain or subdomain you own so that it serves your short links.", "If it already has a website, that website stops being shown once the DNS points here.", "Write just the name, such as go.yourdomain.com, and add it. Then follow its steps."],
    es: ["Añadir un dominio", "Registra un dominio o subdominio tuyo para que sirva tus enlaces cortos.", "Si ya tiene una web, dejará de mostrarse cuando el DNS apunte aquí.", "Escribe solo el nombre, como ir.tudominio.com, y añádelo. Después sigue sus pasos."],
  },
  domainSteps: {
    en: ["Connecting a domain", "The DNS sends visitors to this server, activating makes the server answer for that name and get its certificate, and the check confirms both.", "An old record left beside the new one makes it fail now and then. Removing the domain here also deletes its alias and its DNS records that point to this website.", "Do the steps in order. Wait a few minutes after each change and run the check again."],
    es: ["Conectar un dominio", "El DNS lleva las visitas a este servidor, activar hace que el servidor responda por ese nombre y consiga su certificado, y la comprobación confirma ambos.", "Un registro antiguo junto al nuevo hace que falle a ratos. Quitar aquí el dominio borra también su alias y sus registros DNS que apuntan a esta web.", "Haz los pasos en orden. Espera unos minutos tras cada cambio y repite la comprobación."],
  },
  keepSite: {
    en: ["Keeping its website", "Instead of moving the domain, its own website redirects one path to your links.", "The domain is not added here and its DNS is not touched. If the rule is wrong that path shows an error.", "Copy the rule for your kind of website into it and try one link through that path."],
    es: ["Conservar su web", "En lugar de mover el dominio, su propia web redirige una ruta a tus enlaces.", "El dominio no se añade aquí ni se toca su DNS. Si la regla está mal, esa ruta mostrará un error.", "Copia en esa web la regla que le corresponda y prueba un enlace por esa ruta."],
  },
  createQuiz: {
    en: ["Create a quiz", "Makes a new quiz of the chosen type, with its own address.", "It starts paused. The name is only for you.", "Give it a name, choose the type and press Create quiz."],
    es: ["Crear un cuestionario", "Crea un cuestionario nuevo del tipo elegido, con su propia dirección.", "Empieza en pausa. El nombre es solo para ti.", "Ponle nombre, elige el tipo y pulsa Crear cuestionario."],
  },
  manageQuiz: {
    en: ["Quiz details", "Its short links and aliases, its name, its internal address and the answers received.", "Unlinking a link makes it lead elsewhere wherever it is published. Deleting the quiz removes its answers.", "Share a short link or alias rather than the internal address: you can change where it leads."],
    es: ["Detalles del cuestionario", "Sus enlaces cortos y alias, su nombre, su dirección interna y las respuestas recibidas.", "Desvincular un enlace hace que lleve a otro sitio donde esté publicado. Borrar el cuestionario elimina sus respuestas.", "Comparte un enlace corto o alias en vez de la dirección interna: puedes cambiar adónde lleva."],
  },
  responses: {
    en: ["Answers", "What each person wrote when finishing the quiz. Only people who may edit see them.", "They hold personal data. A deleted answer cannot be recovered, and a contact already sent to Brevo stays there.", "Open an answer to read it; delete it if the person asks you to."],
    es: ["Respuestas", "Lo que escribió cada persona al terminar el cuestionario. Solo las ve quien puede editar.", "Contienen datos personales. Una respuesta borrada no se recupera, y un contacto ya enviado a Brevo sigue allí.", "Abre una respuesta para leerla; bórrala si la persona te lo pide."],
  },
  quizStats: {
    en: ["Quiz statistics", "Visits are openings of the quiz pages; leads are completed quizzes. Link clicks are those of the quiz’s short links.", "Previews and your own visits are not counted. Deleting statistics keeps the answers and cannot be undone.", "Choose all quizzes or one, and a period."],
    es: ["Estadísticas de cuestionarios", "Las visitas son aperturas de las páginas; los contactos, cuestionarios completados. Los clics son los de sus enlaces cortos.", "No cuentan las vistas previas ni tus visitas. Borrar estadísticas conserva las respuestas y no se puede deshacer.", "Elige todos los cuestionarios o uno, y un periodo."],
  },
  byQuiz: {
    en: ["By quiz", "Compares the quizzes in the chosen period.", "A link older than its quiz only counts clicks made after the quiz was created.", "Click a name to see the statistics of that quiz."],
    es: ["Por cuestionario", "Compara los cuestionarios en el periodo elegido.", "Un enlace anterior a su cuestionario solo cuenta los clics hechos desde que este se creó.", "Pulsa un nombre para ver las estadísticas de ese cuestionario."],
  },
  accessLog: {
    en: ["Access log", "Who opened or tried to open the dashboard: result, user, device and address.", "Only the last 100 entries are shown and they are kept for 90 days. Many wrong attempts block signing in for a while.", "Check it for sign-ins you do not recognise; if you see one, change the password."],
    es: ["Registro de accesos", "Quién abrió o intentó abrir el panel: resultado, usuario, equipo y dirección.", "Solo se ven las últimas 100 entradas y se guardan 90 días. Muchos intentos fallidos bloquean el acceso un rato.", "Revísalo por si hay accesos que no reconozcas; si ves alguno, cambia la contraseña."],
  },
  profile: {
    en: ["Profile", "Your account and password.", "Changing the password closes the sessions open on other devices.", "Write the current password and the new one twice. Use 12 characters or more."],
    es: ["Perfil", "Tu cuenta y tu contraseña.", "Al cambiar la contraseña se cierran las sesiones abiertas en otros equipos.", "Escribe la contraseña actual y la nueva dos veces. Usa 12 caracteres o más."],
  },
  settings: {
    en: ["Settings", "Users, their permission groups and workspaces. Only administrators see it.", "A person with more permissions can delete statistics or change links.", "Give each person their own user and the smallest group that is enough."],
    es: ["Configuración", "Usuarios, sus grupos de permisos y los espacios de trabajo. Solo la ven los administradores.", "Quien tiene más permisos puede borrar estadísticas o cambiar enlaces.", "Da a cada persona su propio usuario y el grupo más pequeño que le baste."],
  },
  groups: {
    en: ["Permission groups", "Each user belongs to a group that decides what they can see and do.", "Admins can do everything; Full access cannot manage users; Readers only look, without IP addresses.", "Read the descriptions before choosing a group for someone."],
    es: ["Grupos de permisos", "Cada usuario pertenece a un grupo que decide qué puede ver y hacer.", "Admins lo hacen todo; Full access no gestiona usuarios; Readers solo consultan, sin direcciones IP.", "Lee las descripciones antes de elegir el grupo de alguien."],
  },
  newUser: {
    en: ["New user", "Creates another way into the dashboard.", "Whoever has the password gets that group’s permissions.", "Choose a name, a long password and a group, and send the password through a safe channel."],
    es: ["Nuevo usuario", "Crea otra forma de entrar al panel.", "Quien tenga la contraseña obtiene los permisos de ese grupo.", "Elige nombre, una contraseña larga y un grupo, y envía la contraseña por un medio seguro."],
  },
  users: {
    en: ["Users", "Everyone who can sign in, with their group and whether they are active.", "A disabled or deleted user can no longer get in. The owner cannot be removed here.", "Change a group, a password or the active box and save."],
    es: ["Usuarios", "Quienes pueden entrar, con su grupo y si están activos.", "Un usuario desactivado o borrado ya no puede entrar. Al propietario no se le puede quitar desde aquí.", "Cambia el grupo, la contraseña o la casilla de activo y guarda."],
  },
  workspaces: {
    en: ["Workspaces", "Separate views for a client or business: each covers some pages of the website and has its own links and members.", "Members only see what their workspace covers. Changing its pages changes what they see.", "Create one, write its pages, add members and switch to it from the top."],
    es: ["Espacios de trabajo", "Vistas separadas para un cliente o negocio: cada una cubre unas páginas de la web y tiene sus enlaces y miembros.", "Los miembros solo ven lo que cubre su espacio. Cambiar sus páginas cambia lo que ven.", "Crea uno, escribe sus páginas, añade miembros y cámbiate a él desde arriba."],
  },
  members: {
    en: ["Members", "The people who can enter this workspace and what they may do in it.", "A member’s group here applies only to this workspace.", "Pick a user and a group and add them; remove them to take the access away."],
    es: ["Miembros", "Las personas que pueden entrar en este espacio y lo que pueden hacer en él.", "El grupo de un miembro aquí vale solo para este espacio.", "Elige un usuario y un grupo y añádelo; quítalo para retirarle el acceso."],
  },
} satisfies Record<string, Record<Locale, Entry>>;

export type HelpTopic = keyof typeof topics;
export const helpTopics: Record<HelpTopic, Record<Locale, Entry>> = topics;
